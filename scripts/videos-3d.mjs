// Vidéos TikTok / Instagram (1080 × 1920, MP4, sans son) des pièges sur l'échiquier en verre 3D de l'appli
// (js/piege3d.js, le même lecteur que « Voir le piège en 3D »), filmé image par image avec une horloge contrôlée
// (Playwright page.clock), avec de gros textes à l'écran en français ou en anglais. Musique : ajoutée dans TikTok.
// Les coups viennent de la fiche (vérifiée par Stockfish, profondeur 18) et sont rejoués par chess.js ;
// le script s'arrête si la ligne ne finit pas sur un mat. Les textes ne reprennent que la fiche.
//
// Prérequis : FULL_CONTENT=1 npm run build, puis servir dist/ (node scripts/serve.mjs 4190 dist /coach-echecs/).
// BASE_URL=http://localhost:4190/coach-echecs/ node scripts/videos-3d.mjs <dossier de sortie> [id…] [--lang fr|en]
import { readFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Chess } from 'chess.js';
import { chromium } from 'playwright';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE_URL || 'http://localhost:4190/coach-echecs/';
const FPS = 30;

// {N} = nombre de coups jusqu'au mat (calculé). Textes repris des fiches.
export const VIDEOS = [
  {
    id: 'mat-etouffe-caro-kann', fiche: 'ck-karpov', camp: 'w',
    titre: ['Mat en {N} coups', 'Mate in {N} moves'], sous: ['Le piège de la Caro-Kann', 'The Caro-Kann trap'],
    question: ['Tu vois le mat en 1 coup ?', 'Can you see mate in 1?'],
    mat: ['Le pion e7 est cloué par la Dame e2 : il ne peut pas prendre le Cavalier.', 'The e7 pawn is pinned by the queen on e2: it can’t take the knight.'],
    retenir: ['Avec les Noirs, joue d’abord 5…Cdf6.', 'As Black, play 5…Ndf6 first.'],
  },
  {
    id: 'blackburne-shilling', fiche: 'ita-blackburne', camp: 'b',
    titre: ['Il attaque ta Dame et ta Tour…', 'He attacks your queen and rook…'], sous: ['Partie italienne · mat en {N} coups', 'Italian Game · mate in {N} moves'],
    question: ['La fourchette Dame + Tour… c’est exactement ce que veulent les Noirs.', 'The queen + rook fork… is exactly what Black wants.'],
    mat: ['…Dxg2, …Dxe4+ et …Cf3 : mat.', '…Qxg2, …Qxe4+ and …Nf3: mate.'],
    retenir: ['Avec les Blancs, après 3…Cd4, le plus simple est 4.Cxd4.', 'As White, after 3…Nd4, the simplest is 4.Nxd4.'],
  },
  {
    id: 'piege-englund', fiche: 'gd-englund', camp: 'b',
    titre: ['Un coup naturel… et c’est mat', 'A natural move… and it’s mate'], sous: ['Gambit Englund · mat en {N} coups', 'Englund Gambit · mate in {N} moves'],
    question: ['…Fb4 ! va clouer le Fou c3.', '…Bb4! is coming to pin the c3 bishop.'],
    mat: ['…Fb4 a cloué, …Dc1 conclut.', '…Bb4 pinned, …Qc1 finishes it.'],
    retenir: ['Avec les Blancs, joue 6.Cc3 au lieu de Fc3.', 'As White, play 6.Nc3 instead of Bc3.'],
  },
];

const FR = { N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' };
const sanL = (s, lang) => (lang === 'en' ? s : s.replace(/^[NBRQK]/, (c) => FR[c]).replace(/=([NBRQ])/, (_, c) => '=' + FR[c]));

export function preparer(v, fiche, lang) {
  const toks = fiche.piege.ligne.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);
  const c = new Chess();
  const san = [];
  const labels = [];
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
  const N = Math.ceil(san.length / 2);
  const T = (x) => x[lang === 'en' ? 1 : 0].replace('{N}', N);
  return { san, labels, marked, titre: T(v.titre), sous: T(v.sous), question: T(v.question), mat: T(v.mat), retenir: T(v.retenir) };
}

const LOGO = '<svg viewBox="0 0 24 24"><path d="M6 21h12M8.5 21c-.3-2.6.7-4.6 3-6.5l-3.2.7-1.8 1.3L5 14.2c.5-2.6 2.2-4.8 4.5-6.2L10 4.5l1.6 1.8C15.5 6.3 18 9.6 18 14v7"/><path d="M11 9.5h.01"/></svg>';

const page = (lang) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><link rel="stylesheet" href="./css/app.css"><style>
@font-face{font-family:VFraunces;src:url(./fonts/fraunces-latin-wght-normal.woff2) format('woff2');font-weight:100 900}
@font-face{font-family:VInst;src:url(./fonts/instrument-sans-latin-wght-normal.woff2) format('woff2');font-weight:100 900}
@font-face{font-family:VMono;src:url(./fonts/jetbrains-mono-latin-wght-normal.woff2) format('woff2');font-weight:100 900}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:radial-gradient(120% 70% at 50% 45%,#22382C,#0B1510 75%)}
.p3d{inset:auto 0 auto 0!important;top:400px!important;height:1100px!important;background:transparent!important;-webkit-mask-image:linear-gradient(transparent,#000 14%,#000 84%,transparent);mask-image:linear-gradient(transparent,#000 14%,#000 84%,transparent)}
.p3d-haut,.p3d-bas,.p3d-charge{display:none!important}
#v{position:fixed;inset:0;z-index:99999;pointer-events:none;font-family:VInst,sans-serif;color:#F5F1E8}
.ombre{text-shadow:0 4px 24px rgba(0,0,0,.8),0 2px 4px rgba(0,0,0,.6)}
#haut{position:absolute;top:150px;left:70px;right:70px;text-align:center;transition:none}
#titre{font-family:VFraunces,serif;font-weight:700;font-size:104px;line-height:1.04;letter-spacing:-1px}
#sous{font-size:48px;font-weight:600;margin-top:20px;color:#E3EADF}
#coup{position:absolute;top:420px;z-index:2;left:0;right:0;text-align:center}
.pill{display:inline-block;background:#F5F1E8;color:#1B4332;font-family:VMono;font-weight:700;font-size:60px;padding:18px 40px;border-radius:26px;box-shadow:0 8px 0 #0F2A1F,0 10px 40px rgba(0,0,0,.4)}
.pill.err{background:#E5484D;color:#fff;box-shadow:0 8px 0 #7A1E21,0 10px 40px rgba(0,0,0,.4)}
.pill.ok{background:#9BE0B4;color:#0D2A18;box-shadow:0 8px 0 #2D6A4F,0 10px 40px rgba(0,0,0,.4)}
#bas{position:absolute;top:1460px;left:80px;right:80px;text-align:center}
#gros{font-family:VFraunces,serif;font-weight:700;font-size:96px;line-height:1.05}
#gros.err{color:#FF8A8A}#gros.ok{color:#9BE0B4}
#petit{font-size:50px;font-weight:600;line-height:1.25;margin-top:20px}
#retenir,#fin{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 90px;opacity:0}
#retenir{background:rgba(12,28,20,.72)}
#retenir .etiq{font-family:VMono;font-weight:700;font-size:46px;letter-spacing:2px;text-transform:uppercase;color:#9BE0B4}
#retenir .txt{font-family:VFraunces,serif;font-weight:700;font-size:84px;line-height:1.12;margin-top:30px}
#fin{background:#1B4332}
#fin svg{width:190px;height:190px;stroke:#F5F1E8;fill:none;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
#fin h2{color:#F5F1E8;font-family:VFraunces,serif;font-size:110px;font-weight:700;margin:30px 0 0}
#fin p{font-size:50px;margin:28px 0 0;color:#DCE7DA;line-height:1.3}
#fin .url{margin-top:64px;background:#F5F1E8;color:#1B4332;font-family:VMono;font-weight:700;font-size:56px;padding:28px 52px;border-radius:26px;box-shadow:0 8px 0 #0F2A1F}
</style></head><body>
<div id="v"><div id="haut" class="ombre"><div id="titre"></div><div id="sous"></div></div><div id="coup"></div>
<div id="bas" class="ombre"><div id="gros"></div><div id="petit"></div></div>
<div id="retenir"><div class="etiq">${lang === 'en' ? 'Remember' : 'À retenir'}</div><div class="txt" id="rtxt"></div></div>
<div id="fin">${LOGO}<h2>BlitzRefute</h2><p>${lang === 'en' ? 'Learn the traps in your openings, and stop falling into them.' : 'Apprends les pièges de tes ouvertures, et à ne plus tomber dedans.'}</p><div class="url">blitzrefute.com</div><p style="font-size:40px">${lang === 'en' ? 'Free, on phone and computer' : 'Gratuit, sur téléphone et ordinateur'}</p></div></div>
<script>
// Horloge simulée : l'heure passée aux animations = performance.now() (sinon les mouvements se figent).
{ const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => cb(performance.now())); }
</script>
<script type="module">
import { rejouer3D } from './js/piege3d.js';
window.lancer = (o) => rejouer3D(o);
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
window.etape = () => Number(document.querySelector('.p3d-coups .actuel')?.dataset.p3dCoup || 0);
window.habiller = (D, etape, phase, f) => {
  const { labels, marked, titre, sous, question, mat, retenir } = D;
  const n = labels.length;
  const avant = etape <= marked;
  $('haut').style.opacity = avant ? 1 : 0;
  $('titre').textContent = titre; $('sous').textContent = sous;
  const i = etape - 1;
  $('coup').style.opacity = phase === 'fin' || avant ? 0 : 1; // pendant l'accroche, l'ouverture défile sans étiquette
  $('coup').innerHTML = etape ? '<span class="pill ' + (i === marked ? 'err' : i > marked ? 'ok' : '') + '">' + esc(labels[i]) + (i === marked ? ' ??' : '') + '</span>' : '';
  let gros = '', petit = '', cls = '';
  if (etape > marked && etape < n) { gros = ${JSON.stringify(lang === 'en' ? 'Mistake!' : 'Erreur !')}; petit = question; cls = 'err'; }
  else if (etape === n) { gros = ${JSON.stringify(lang === 'en' ? 'Checkmate!' : 'Échec et mat !')}; petit = mat; cls = 'ok'; }
  $('gros').textContent = gros; $('gros').className = cls; $('petit').textContent = petit;
  $('rtxt').textContent = retenir;
  $('retenir').style.opacity = phase === 'retenir' ? Math.min(1, f * 4) : phase === 'fin' ? Math.max(0, 1 - f * 8) : 0;
  $('fin').style.opacity = phase === 'fin' ? Math.min(1, f * 8) : 0;
};
</script></body></html>`;

async function rendre(navigateur, v, fiche, lang, sortie) {
  const D = preparer(v, fiche, lang);
  const ctx = await navigateur.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p); // capture directe (page.screenshot attend une image que l'horloge simulée bloque)
  await p.clock.install({ time: new Date('2026-12-16T12:00:00Z') });
  await p.clock.pauseAt(new Date('2026-12-16T12:00:01Z')); // horloge arrêtée : elle n'avance que de 1/30 s par image (sinon saccades)
  await p.addInitScript((l) => { localStorage.setItem('coach-echecs:langue', l); }, lang);
  await p.route(`${BASE}video3d.html`, (r) => r.fulfill({ contentType: 'text/html', body: page(lang) }));
  await p.goto(`${BASE}video3d.html`);
  await p.waitForFunction(() => typeof window.lancer === 'function');
  await p.evaluate((o) => { window.__ok = window.lancer(o); }, { san: D.san, marked: D.marked, debut: D.marked, camp: v.camp, titre: D.titre, piege: true, texte: D.mat });
  // Chargement de three.js et des pièces : horloge avancée par petits pas jusqu'au plateau.
  for (let k = 0; k < 200 && !(await p.evaluate(() => !!document.querySelector('.p3d canvas'))); k++) { await p.clock.runFor(50); await p.waitForTimeout(20); }
  await p.evaluate(() => document.fonts.ready);
  const fichier = path.join(sortie, `${v.id}-${lang}.mp4`);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', fichier], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = D.san.length;
  const pas = 1000 / FPS;
  let phase = 'jeu', tPhase = 0, images = 0;
  const DUREES = { mat: 2.6, retenir: 3.2, fin: 3.2 };
  for (;;) {
    const etape = await p.evaluate(() => window.etape());
    if (phase === 'jeu' && etape === n) { phase = 'mat'; tPhase = 0; }
    if (phase !== 'jeu' && tPhase >= DUREES[phase]) {
      if (phase === 'fin') break;
      phase = phase === 'mat' ? 'retenir' : 'fin'; tPhase = 0;
    }
    await p.evaluate(([d, e, ph, f]) => window.habiller(d, e, ph, f), [D, etape, phase, tPhase]);
    const img = Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 })).data, 'base64');
    if (!ff.stdin.write(img)) await new Promise((r) => ff.stdin.once('drain', r));
    images++;
    await p.clock.runFor(etape < D.marked ? pas * 2 : pas); // ouverture en accéléré (× 2), le piège à vitesse normale
    if (phase !== 'jeu') tPhase += 1 / FPS;
    if (images > FPS * 90) throw new Error(`${v.id} : film trop long`);
  }
  ff.stdin.end();
  await new Promise((r, j) => ff.on('close', (c) => (c ? j(new Error(`ffmpeg ${c}`)) : r())));
  await ctx.close();
  console.log(`${fichier} : ${(images / FPS).toFixed(1)} s`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const li = args.indexOf('--lang');
  const langs = li >= 0 ? [args.splice(li, 2)[1]] : ['fr', 'en'];
  const [sortie = 'videos-3d', ...ids] = args;
  mkdirSync(sortie, { recursive: true });
  const data = JSON.parse(readFileSync(path.join(RACINE, 'site/data/repertoire.json'), 'utf8'));
  const navigateur = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const v of VIDEOS.filter((x) => !ids.length || ids.includes(x.id))) {
    const fiche = data.entries.find((e) => e.id === v.fiche);
    if (!fiche?.piege) throw new Error(`${v.id} : fiche ${v.fiche} sans piège`);
    for (const lang of langs) await rendre(navigateur, v, fiche, lang, sortie);
  }
  await navigateur.close();
}
