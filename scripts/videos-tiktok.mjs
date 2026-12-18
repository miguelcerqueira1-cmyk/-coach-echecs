// Vidéos TikTok / Instagram « accrocheuses » (1080 × 1920, MP4, sans son), 3 formats :
//   trouve     « Mat en 1. Tu le vois ? » : compte à rebours puis réponse au ralenti ;
//   jamais     « Ne joue JAMAIS ce coup » : le coup fautif tout de suite, le mat en quelques secondes ;
//   adversaire « Si les Noirs jouent… » : le réflexe qui perd, puis le bon coup.
// Toutes finissent sur l'appli (vraie capture de l'écran de leçon) + « Essai Pro 7 jours gratuits ».
// Échiquier en verre de l'appli (js/piege3d.js, mode pilote : caméra proche, ralenti, pièces prises qui éclatent).
// Les coups viennent des fiches (vérifiées par Stockfish, profondeur 18) et sont rejoués par chess.js ; les textes ne
// reprennent que la fiche. Pour chaque vidéo, un fichier .txt donne le texte de la voix off, minuté (à coller dans la
// synthèse vocale de CapCut ou TikTok), et une légende proposée.
//
// Prérequis : FULL_CONTENT=1 npm run build, puis servir dist/ (node scripts/serve.mjs 4190 dist /coach-echecs/).
// BASE_URL=http://localhost:4190/coach-echecs/ node scripts/videos-tiktok.mjs <dossier de sortie> [id…] [--lang fr|en]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Chess } from 'chess.js';
import { chromium } from 'playwright';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE_URL || 'http://localhost:4190/coach-echecs/';
const FPS = 30;
const FR = { N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' };
const sanL = (s, lang) => (lang === 'en' ? s : s.replace(/^[NBRQK]/, (c) => FR[c]).replace(/=([NBRQ])/, (_, c) => '=' + FR[c]));

// Textes : [fr, en]. Ils ne disent que ce que dit la fiche (et ce que chess.js vérifie : mat, nombre de coups).
export const VIDEOS = [
  {
    id: 'trouve-mat-caro-kann', format: 'trouve', fiche: 'ck-karpov',
    titre: ['Mat en 1.', 'Mate in 1.'], sous: ['Les Blancs jouent. Tu le vois ?', 'White to play. Can you see it?'],
    pourquoi: ['Le pion e7 est cloué par la Dame e2 : il ne peut pas prendre.', 'The e7 pawn is pinned by the queen on e2: it can’t take.'],
    retenir: ['Avec les Noirs, joue d’abord 5…Cdf6.', 'As Black, play 5…Ndf6 first.'],
    voix: {
      debut: ['Les Blancs matent en un coup. Tu le vois ?', 'White mates in one. Can you see it?'],
      compte: ['Trois… deux… un…', 'Three… two… one…'],
      mat: ['Cavalier d6. Échec et mat !', 'Knight d6. Checkmate!'],
      pourquoi: ['Le pion e7 ne peut pas prendre : il est cloué par la Dame.', 'The e7 pawn can’t take: it’s pinned by the queen.'],
      retenir: ['Avec les Noirs, joue d’abord cavalier f6 avec l’autre cavalier.', 'As Black, play the other knight to f6 first.'],
    },
    legende: ['Tu l’avais trouvé ? Dis-le en commentaire. Le piège de la Caro-Kann.', 'Did you find it? Tell me in the comments. The Caro-Kann trap.'],
  },
  {
    id: 'jamais-englund', format: 'jamais', fiche: 'gd-englund',
    titre: ['Ne joue JAMAIS ce coup', 'NEVER play this move'], sous: ['Gambit Englund, avec les Blancs', 'Englund Gambit, as White'],
    cloue: ['…Fb4 ! cloue le Fou c3', '…Bb4! pins the c3 bishop'],
    mat: ['…Fb4 a cloué, …Dc1 conclut.', '…Bb4 pinned, …Qc1 finishes it.'],
    retenir: ['Joue 6.Cc3 au lieu de Fc3.', 'Play 6.Nc3 instead of Bc3.'],
    voix: {
      debut: ['Avec les Blancs, ne joue jamais ce coup.', 'As White, never play this move.'],
      cloue: ['Fou b4 cloue le fou…', 'Bishop b4 pins the bishop…'],
      mat: ['… et Dame c1, échec et mat.', '… and queen c1, checkmate.'],
      retenir: ['Joue cavalier c3 à la place.', 'Play knight c3 instead.'],
    },
    legende: ['Le piège du gambit Englund : tu serais tombé dedans ?', 'The Englund Gambit trap: would you have fallen for it?'],
  },
  {
    id: 'adversaire-italienne', format: 'adversaire', fiche: 'ita-blackburne', depart: 6, bon: 'Nxd4',
    titre: ['Si les Noirs jouent 3…Cd4', 'If Black plays 3…Nd4'], sous: ['Partie italienne', 'Italian Game'],
    reflexe: ['Le réflexe : prendre e5 ?', 'The reflex: take on e5?'],
    fourchette: ['La fourchette Dame + Tour… c’est ce que veulent les Noirs.', 'The queen + rook fork… is what Black wants.'],
    mat: ['…Dxg2, …Dxe4+ et …Cf3 : mat.', '…Qxg2, …Qxe4+ and …Nf3: mate.'],
    plutot: ['Le plus simple :', 'The simplest:'],
    voix: {
      debut: ['Dans l’Italienne, les Noirs jouent cavalier d4. Tu fais quoi ?', 'In the Italian, Black plays knight d4. What do you do?'],
      reflexe: ['Le réflexe : prendre e5… puis la fourchette en f7 ?', 'The reflex: take on e5… then the fork on f7?'],
      mat: ['C’est exactement ce que veulent les Noirs. Mat.', 'That’s exactly what Black wants. Mate.'],
      plutot: ['Le plus simple : cavalier prend d4.', 'The simplest: knight takes d4.'],
    },
    legende: ['Le piège de Blackburne-Shilling dans l’Italienne : sauvegarde pour ta prochaine partie.', 'The Blackburne-Shilling trap in the Italian: save it for your next game.'],
  },
];

const FIN = {
  titre: ['Apprends tes ouvertures, coup par coup', 'Learn your openings, move by move'],
  essai: ['Essai Pro 7 jours gratuits', '7-day free Pro trial'],
  voix: ['Apprends tes ouvertures coup par coup avec BlitzRefute. Sept jours de Pro gratuits.', 'Learn your openings move by move with BlitzRefute. Seven days of Pro, free.'],
};

export function preparer(v, fiche, lang) {
  const k = lang === 'en' ? 1 : 0;
  const toks = fiche.piege.ligne.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);
  const c = new Chess();
  const san = [], labels = [];
  let marked = -1;
  for (const t of toks) {
    const m = c.move(t.replace(/[?!]+$/, ''));
    if (/\?/.test(t)) marked = san.length;
    const num = Math.ceil(c.history().length / 2);
    labels.push((m.color === 'w' ? `${num}.` : `${num}…`) + sanL(m.san, lang));
    san.push(m.san);
  }
  if (!c.isCheckmate()) throw new Error(`${v.id} : la ligne ne finit pas sur un mat`);
  if (marked < 0) throw new Error(`${v.id} : pas de coup fautif marqué`);
  if (v.format === 'trouve' && san.length !== marked + 2) throw new Error(`${v.id} : « Mat en 1 » demande un mat juste après l’erreur`);
  const T = {};
  for (const [cle, val] of Object.entries(v)) if (Array.isArray(val) && val.length === 2 && typeof val[0] === 'string') T[cle] = val[k];
  const voix = Object.fromEntries(Object.entries(v.voix).map(([cle, val]) => [cle, val[k]]));
  let bon = null;
  if (v.bon) {
    const b = new Chess(); san.slice(0, v.depart).forEach((s) => b.move(s));
    const m = b.move(v.bon);
    bon = { san: m.san, label: `${Math.ceil(b.history().length / 2)}.${sanL(m.san, lang)}` };
  }
  return { format: v.format, san, labels, marked, depart: v.depart ?? 0, bon, T, voix, fin: { titre: FIN.titre[k], essai: FIN.essai[k], voix: FIN.voix[k] }, lang };
}

const page = (lang) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><link rel="stylesheet" href="./css/app.css"><style>
@font-face{font-family:VFraunces;src:url(./fonts/fraunces-latin-wght-normal.woff2) format('woff2');font-weight:100 900}
@font-face{font-family:VInst;src:url(./fonts/instrument-sans-latin-wght-normal.woff2) format('woff2');font-weight:100 900}
@font-face{font-family:VMono;src:url(./fonts/jetbrains-mono-latin-wght-normal.woff2) format('woff2');font-weight:100 900}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:radial-gradient(120% 70% at 50% 50%,#22382C,#0B1510 75%)}
.p3d{inset:auto 0 auto 0!important;top:330px!important;height:1300px!important;background:transparent!important;-webkit-mask-image:linear-gradient(transparent,#000 10%,#000 86%,transparent);mask-image:linear-gradient(transparent,#000 10%,#000 86%,transparent)}
.p3d-haut,.p3d-bas,.p3d-charge{display:none!important}
#v{position:fixed;inset:0;z-index:99999;pointer-events:none;font-family:VInst,sans-serif;color:#F5F1E8}
#v>*{opacity:0}
.ombre{text-shadow:0 4px 24px rgba(0,0,0,.85),0 2px 4px rgba(0,0,0,.7)}
#haut{position:absolute;top:170px;left:60px;right:60px;text-align:center}
#titre{font-family:VFraunces,serif;font-weight:800;font-size:112px;line-height:1.02;letter-spacing:-1.5px}
#titre.rouge{color:#FF8A8A}
#sous{font-size:54px;font-weight:600;margin-top:22px;color:#E3EADF}
#compte{position:absolute;top:620px;left:0;right:0;text-align:center;font-family:VFraunces,serif;font-weight:800;font-size:440px;line-height:1;color:#9BE0B4;text-shadow:0 10px 0 #0F2A1F,0 20px 60px rgba(0,0,0,.8)}
#coup{position:absolute;top:400px;transition:none;left:0;right:0;text-align:center}
.pill{display:inline-block;background:#F5F1E8;color:#1B4332;font-family:VMono;font-weight:700;font-size:76px;padding:20px 48px;border-radius:30px;box-shadow:0 9px 0 #0F2A1F,0 12px 40px rgba(0,0,0,.45)}
.pill.err{background:#E5484D;color:#fff;box-shadow:0 9px 0 #7A1E21,0 12px 40px rgba(0,0,0,.45)}
.pill.ok{background:#9BE0B4;color:#0D2A18;box-shadow:0 9px 0 #2D6A4F,0 12px 40px rgba(0,0,0,.45)}
#bas{position:absolute;top:1330px;left:70px;right:110px;text-align:center}
#gros{font-family:VFraunces,serif;font-weight:800;font-size:112px;line-height:1.04}
#gros.err{color:#FF8A8A}#gros.ok{color:#9BE0B4}
#petit{font-size:56px;font-weight:600;line-height:1.22;margin-top:22px}
#retenir{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 90px;background:rgba(12,28,20,.78)}
#retenir .etiq{font-family:VMono;font-weight:700;font-size:50px;letter-spacing:2px;text-transform:uppercase;color:#9BE0B4}
#retenir .txt{font-family:VFraunces,serif;font-weight:800;font-size:96px;line-height:1.1;margin-top:34px}
#fin{position:absolute;inset:0;background:#1B4332;display:flex;flex-direction:column;align-items:center}
#fin h2{margin:150px 70px 0;color:#F5F1E8;font-family:VFraunces,serif;font-size:80px;line-height:1.06;font-weight:800;text-align:center}
#tel{margin-top:44px;width:420px;height:910px;border-radius:64px;background:#0B1510;padding:16px;box-shadow:0 30px 80px rgba(0,0,0,.5);position:relative}
#tel img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:50px;display:block}
#essai{position:relative;margin-top:-80px;transform:rotate(-3deg);white-space:nowrap;background:#F5F1E8;color:#1B4332;font-family:VFraunces,serif;font-weight:800;font-size:66px;padding:26px 50px;border-radius:30px;box-shadow:0 10px 0 #0F2A1F,0 16px 50px rgba(0,0,0,.4)}
#url{position:relative;margin-top:40px;text-align:center;font-family:VMono;font-weight:700;font-size:54px;color:#F5F1E8}
</style></head><body>
<div id="v"><div id="haut" class="ombre"><div id="titre"></div><div id="sous"></div></div>
<div id="compte" class="ombre"></div><div id="coup"></div>
<div id="bas" class="ombre"><div id="gros"></div><div id="petit"></div></div>
<div id="retenir"><div class="etiq">${lang === 'en' ? 'Remember' : 'À retenir'}</div><div class="txt" id="rtxt"></div></div>
<div id="fin"><h2 id="ftitre"></h2><div id="tel"><img src="./video-appli-${lang}.png" alt=""></div><div id="essai"></div><div id="url">blitzrefute.com</div></div></div>
<script>
{ const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => cb(performance.now())); }
</script>
<script type="module">
import { rejouer3D } from './js/piege3d.js';
const $ = (id) => document.getElementById(id);
const att = (ms) => new Promise((r) => setTimeout(r, ms));
// Fondu / zoom d'un élément (piloté par l'horloge de la page, comme le plateau).
const fondu = (el, vers, ms = 220, zoom = 0) => new Promise((fin) => {
  const de = Number(el.style.opacity || 0), t0 = performance.now();
  const pas = (now) => { const t = Math.min(1, (now - t0) / ms); el.style.opacity = de + (vers - de) * t;
    if (zoom) el.style.transform = 'scale(' + (1 + zoom * (1 - t)) + ')'; if (t < 1) requestAnimationFrame(pas); else fin(); };
  requestAnimationFrame(pas);
});
const pill = (txt, cls = '') => { $('coup').innerHTML = '<span class="pill ' + cls + '"></span>'; $('coup').firstChild.textContent = txt; };
window.__voix = [];
let t0 = 0;
const voix = (txt) => window.__voix.push({ t: (performance.now() - t0) / 1000, txt });
const P = {};
window.film = async (D) => {
  const { san, labels, marked, T, lang } = D;
  const n = san.length;
  await rejouer3D({ san, marked, camp: 'w', titre: T.titre, piege: true, pilote: P });
  const B = P.base(), S = P.sens, V = (x, z) => new P.T.Vector3(x, 0, z);
  const versCase = (sq, o = {}) => { const p = P.pos(sq); return { theta: S + (o.theta ?? 0.5), phi: o.phi ?? 0.62, dist: B * (o.dist ?? 0.62), c: V(p.x * 0.7, p.z * 0.7) }; };
  // Vue d'ensemble lisible (presque de dessus), centrée sur la zone de l'action.
  const vue = (o = {}) => ({ theta: S + (o.theta ?? 0.15), phi: o.phi ?? 0.52, dist: B * (o.dist ?? 0.72), c: V(o.x ?? 0, o.z ?? 0) });
  // Le coup qui mate : la caméra cadre la pièce et le roi mis en mat.
  const versMat = (to) => {
    const camp = P.jeu().turn() === 'w' ? 'b' : 'w';
    const roi = P.jeu().board().flat().find((c) => c && c.type === 'k' && c.color === camp).square;
    const a = P.pos(to), b = P.pos(roi);
    return { theta: S + 0.55, phi: 0.74, dist: B * 0.5, c: V((a.x + b.x) / 2, (a.z + b.z) / 2) };
  };
  await document.fonts.ready;
  t0 = performance.now(); window.__go = true;
  const coupSuivant = async (k, o = {}) => { // joue san[k] (etape === k), étiquette, caméra
    const to = P.vise(k);
    if (o.cam !== false && to) P.bouger(versCase(to, o), o.camMs ?? 600);
    pill(labels[k] + (k === marked ? ' ??' : ''), k === marked ? 'err' : k > marked ? 'ok' : '');
    fondu($('coup'), 1, 120);
    await P.avancer();
  };
  const finale = async () => {
    await fondu($('retenir'), 1, 250); await att(2600);
    $('ftitre').textContent = D.fin.titre; $('essai').textContent = D.fin.essai;
    voix(D.fin.voix);
    await fondu($('fin'), 1, 200); await att(4200);
  };

  if (D.format === 'trouve') {
    await P.allerA(marked + 1);
    const cible = P.vise(marked + 1);
    P.placer(vue({ theta: 0.3, z: -1 }));
    $('titre').textContent = T.titre; $('sous').textContent = T.sous;
    voix(D.voix.debut); fondu($('haut'), 1, 150, 0.25);
    P.bouger(vue({ theta: -0.15, z: -1, dist: 0.68 }), 5200);
    await att(1700);
    voix(D.voix.compte);
    for (const c of ['3', '2', '1']) { $('compte').textContent = c; await fondu($('compte'), 1, 90, 0.5); await att(760); await fondu($('compte'), 0, 120); }
    await fondu($('haut'), 0, 200);
    voix(D.voix.mat);
    P.ralenti(1.3);
    await P.bouger(versMat(cible), 700);
    pill(labels[marked + 1], 'ok'); fondu($('coup'), 1, 120);
    await P.avancer();
    P.ralenti(1);
    $('gros').textContent = lang === 'en' ? 'Checkmate!' : 'Échec et mat !'; $('gros').className = 'ok'; $('petit').textContent = '';
    await fondu($('bas'), 1, 150, 0.3);
    await att(700);
    voix(D.voix.pourquoi); $('petit').textContent = T.pourquoi;
    await att(3000);
    voix(D.voix.retenir); $('rtxt').textContent = T.retenir;
  } else if (D.format === 'jamais') {
    await P.allerA(marked);
    const cible = P.vise(marked);
    P.placer(vue({ theta: 0.3, x: -0.8, z: 0.8 }));
    $('titre').textContent = T.titre; $('titre').className = 'rouge'; $('sous').textContent = T.sous;
    voix(D.voix.debut); fondu($('haut'), 1, 150, 0.25);
    await att(900);
    $('coup').style.top = '640px';
    P.ralenti(1.3); await coupSuivant(marked, { theta: 0.4, dist: 0.6 }); P.ralenti(1);
    await att(1300);
    await fondu($('haut'), 0, 200); $('coup').style.top = '';
    P.ralenti(0.7);
    for (let k = marked + 1; k < n - 1; k++) {
      await coupSuivant(k, { theta: 0.3 + (k % 2) * 0.3, dist: 0.62, camMs: 450 });
      if (k === marked + 1) { voix(D.voix.cloue); $('gros').textContent = ''; $('petit').textContent = T.cloue; await fondu($('bas'), 1, 150); await att(1100); }
      else await att(320);
    }
    P.ralenti(1.6);
    voix(D.voix.mat);
    await P.bouger(versMat(P.vise(n - 1)), 600);
    await coupSuivant(n - 1, { cam: false });
    P.ralenti(1);
    $('gros').textContent = lang === 'en' ? 'Checkmate!' : 'Échec et mat !'; $('gros').className = 'ok'; $('petit').textContent = T.mat;
    await att(2400);
    voix(D.voix.retenir); $('rtxt').textContent = T.retenir;
  } else if (D.format === 'adversaire') {
    await P.allerA(D.depart);
    P.placer(vue({ theta: 0.3, z: 0.5 }));
    $('titre').textContent = T.titre; $('sous').textContent = T.sous;
    $('coup').style.top = '640px'; pill(labels[D.depart - 1]); fondu($('coup'), 1, 150);
    voix(D.voix.debut); fondu($('haut'), 1, 150, 0.25);
    P.bouger(vue({ theta: -0.1, z: 0.5, dist: 0.68 }), 3000);
    await att(2600);
    await fondu($('haut'), 0, 200); $('coup').style.top = '';
    voix(D.voix.reflexe); $('gros').textContent = ''; $('petit').textContent = T.reflexe; await fondu($('bas'), 1, 150);
    for (let k = D.depart; k <= marked; k++) { await coupSuivant(k, { theta: 0.3 + (k % 2) * 0.3, camMs: 450 }); await att(k === marked ? 900 : 350); }
    $('petit').textContent = T.fourchette;
    P.ralenti(0.7);
    for (let k = marked + 1; k < n - 1; k++) { await coupSuivant(k, { theta: 0.35 + (k % 2) * 0.3, camMs: 450 }); await att(300); }
    P.ralenti(1.6);
    voix(D.voix.mat);
    await P.bouger(versMat(P.vise(n - 1)), 600);
    await coupSuivant(n - 1, { cam: false });
    P.ralenti(1);
    $('gros').textContent = lang === 'en' ? 'Checkmate!' : 'Échec et mat !'; $('gros').className = 'ok'; $('petit').textContent = T.mat;
    await att(1600);
    // Retour à la position de départ : le bon coup.
    await Promise.all([fondu($('bas'), 0, 150), fondu($('coup'), 0, 150)]);
    await P.allerA(D.depart);
    P.placer(vue({ theta: 0.25, z: 0.5 }));
    $('gros').textContent = T.plutot; $('gros').className = ''; $('petit').textContent = '';
    await fondu($('bas'), 1, 150, 0.2);
    voix(D.voix.plutot);
    await att(500);
    pill(D.bon.label, 'ok'); fondu($('coup'), 1, 120);
    P.ralenti(1.4);
    const de = P.jeu().moves({ verbose: true }).find((m) => m.san === D.bon.san);
    P.bouger(versCase(de.to, { theta: 0.9, phi: 0.85, dist: 0.52 }), 800);
    await P.jouer(D.bon.san);
    P.teinteCase(de.to, '#7FC49A', 0.35);
    P.ralenti(1);
    await att(2000);
    $('rtxt').textContent = T.plutot + ' ' + D.bon.label;
  }
  await finale();
  window.__fini = true;
};
window.__pret = true;
</script></body></html>`;

// Capture de l'écran de leçon de l'appli (téléphone), montrée à la fin de chaque vidéo.
export async function ecranAppli(navigateur, lang) {
  const ctx = await navigateur.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  await p.route(/https:\/\/lichess\.org\//, (r) => r.abort());
  await p.addInitScript((l) => {
    if (sessionStorage.getItem('i')) return;
    localStorage.clear();
    localStorage.setItem('coach-echecs:langue', l);
    localStorage.setItem('coach-echecs:pro', '{"pro":true}');
    localStorage.setItem('coach-echecs:apprendre-v1', JSON.stringify({ onglet: 'variantes' }));
    localStorage.setItem('coach-echecs:entrainement', JSON.stringify({ complet: '0', cOrdre: 'conseil', rep: 'gd', source: 'fiches' }));
    localStorage.setItem('coach-echecs:reglages:v1', JSON.stringify({ budget: 'rapide', autoExplain: false, design: 2 }));
    sessionStorage.setItem('i', '1');
  }, lang);
  await p.goto(`${BASE}#/entrainement`); await p.goto(`${BASE}#/repertoire`);
  await p.click('[data-mes-lecons]'); await p.click('[data-course="gd"]'); await p.click('[data-lesson="gd-orthodoxe"]');
  await p.locator('[data-lecon-simple="gd-orthodoxe"] [data-ls-jouer]').click();
  await p.waitForFunction(() => window.__coach?.engine.state === 'ready', null, { timeout: 60000 });
  await p.waitForTimeout(800); await p.evaluate(() => scrollTo(0, 0));
  const img = await p.screenshot();
  await ctx.close();
  return img;
}

async function rendre(navigateur, v, fiche, lang, sortie, appli) {
  const D = preparer(v, fiche, lang);
  const fichier = path.join(sortie, `${v.id}-${lang}.mp4`);
  const lignes = await enregistrer(navigateur, { html: page(lang), D, lang, appli, fichier, id: v.id });
  ecrireVoix(path.join(sortie, `${v.id}-${lang}.txt`), lignes, v.legende[lang === 'en' ? 1 : 0], lang);
}

// Filme une page de vidéo (window.film(D) → window.__fini) image par image, horloge simulée, en MP4.
// Retourne les lignes de voix off ({ t, txt }) notées par la page (window.__voix).
export async function enregistrer(navigateur, { html, D, lang, appli, fichier, id, maxS = 60 }) {
  const ctx = await navigateur.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p); // capture directe (page.screenshot attend une image que l'horloge simulée bloque)
  await p.clock.install({ time: new Date('2026-12-16T12:00:00Z') });
  await p.clock.pauseAt(new Date('2026-12-16T12:00:01Z')); // horloge arrêtée : elle n'avance que de 1/30 s par image
  await p.addInitScript((l) => { localStorage.setItem('coach-echecs:langue', l); }, lang);
  await p.route(`${BASE}video-tiktok.html`, (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await p.route(`${BASE}video-appli-${lang}.png`, (r) => r.fulfill({ contentType: 'image/png', body: appli }));
  await p.goto(`${BASE}video-tiktok.html`);
  for (let k = 0; k < 200 && !(await p.evaluate(() => window.__pret === true)); k++) { await p.clock.runFor(50); await p.waitForTimeout(20); }
  await p.evaluate((d) => { window.film(d).catch((e) => { window.__erreur = String(e); }); }, D);
  // Chargement de three.js et des pièces, puis film.
  for (let k = 0; k < 300 && !(await p.evaluate(() => !!document.querySelector('.p3d canvas'))); k++) { await p.clock.runFor(50); await p.waitForTimeout(20); }
  for (let k = 0; k < 300 && !(await p.evaluate(() => window.__go === true || !!window.__erreur)); k++) await p.clock.runFor(50);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', fichier], { stdio: ['pipe', 'inherit', 'inherit'] });
  let images = 0;
  for (;;) {
    const [fini, err] = await p.evaluate(() => [window.__fini === true, window.__erreur || '']);
    if (err) throw new Error(`${id} : ${err}`);
    if (fini) break;
    const img = Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 })).data, 'base64');
    if (!ff.stdin.write(img)) await new Promise((r) => ff.stdin.once('drain', r));
    images++;
    await p.clock.runFor(1000 / FPS);
    if (images > FPS * maxS) throw new Error(`${id} : film trop long`);
  }
  ff.stdin.end();
  await new Promise((r, j) => ff.on('close', (c) => (c ? j(new Error(`ffmpeg ${c}`)) : r())));
  const lignes = await p.evaluate(() => window.__voix);
  await ctx.close();
  console.log(`${fichier} : ${(images / FPS).toFixed(1)} s`);
  return lignes;
}

export function ecrireVoix(fichier, lignes, legende, lang) {
  const en = lang === 'en';
  const txt = [
    en ? `Voice-over (paste each line into CapCut / TikTok text-to-speech, at the time shown)` : `Voix off (colle chaque ligne dans la synthèse vocale de CapCut / TikTok, au moment indiqué)`,
    '',
    ...lignes.map((l) => `${l.t.toFixed(1).padStart(5)} s  ${l.txt}`),
    '',
    en ? 'Suggested caption:' : 'Légende proposée :',
    `${legende} #chess #chesstok #${en ? 'chesstips' : 'echecs'} #blitzrefute`,
  ].join('\n');
  writeFileSync(fichier, txt + '\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const li = args.indexOf('--lang');
  const langs = li >= 0 ? [args.splice(li, 2)[1]] : ['fr', 'en'];
  const [sortie = 'videos-tiktok', ...ids] = args;
  mkdirSync(sortie, { recursive: true });
  const data = JSON.parse(readFileSync(path.join(RACINE, 'site/data/repertoire.json'), 'utf8'));
  const navigateur = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const appli = {};
  for (const lang of langs) appli[lang] = await ecranAppli(navigateur, lang);
  for (const v of VIDEOS.filter((x) => !ids.length || ids.includes(x.id))) {
    const fiche = data.entries.find((e) => e.id === v.fiche);
    if (!fiche?.piege) throw new Error(`${v.id} : fiche ${v.fiche} sans piège`);
    for (const lang of langs) await rendre(navigateur, v, fiche, lang, sortie, appli[lang]);
  }
  await navigateur.close();
}
