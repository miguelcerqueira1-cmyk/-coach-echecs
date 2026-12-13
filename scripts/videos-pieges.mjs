// Vidéos verticales (1080 × 1920, MP4) de pièges pour Instagram / TikTok : l'échiquier joue la ligne
// du piège d'une fiche vérifiée (data/repertoire.json, Stockfish profondeur 18), avec le texte à l'écran.
// Chaque ligne est rejouée par chess.js : le script s'arrête si un coup est illégal ou si le mat annoncé
// n'est pas un mat. Pas de musique (à ajouter dans l'appli Instagram / TikTok, sons libres de droits).
//
// node scripts/videos-pieges.mjs <dossier de sortie> [id de vidéo…]
// Demande Playwright (Chromium) et ffmpeg.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { Chess } from 'chess.js';
import { chromium } from 'playwright';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FPS = 30;

// Textes : seulement des faits de la fiche (piege.texte) ; « mat en N coups » est calculé.
export const VIDEOS = [
  {
    id: 'mat-etouffe-caro-kann', fiche: 'ck-karpov', vue: 'w',
    titre: 'Le mat étouffé', sous: 'Caro-Kann · mat en {N} coups',
    erreur: 'Erreur ! Tu vois le mat en 1 coup ?',
    mat: 'Le pion e7 est cloué par la Dame e2 : il ne peut pas prendre le Cavalier.',
  },
  {
    id: 'blackburne-shilling', fiche: 'ita-blackburne', vue: 'b',
    titre: 'Il attaque la Dame et la Tour…', sous: 'Partie italienne · mat en {N} coups',
    erreur: 'Cxf7 attaque la Dame et la Tour… mais c’est un piège',
    mat: 'Les Noirs ont ignoré la fourchette pour attaquer le Roi.',
  },
  {
    id: 'piege-englund', fiche: 'gd-englund', vue: 'b',
    titre: 'Un coup naturel… et c’est mat', sous: 'Gambit Englund · mat en {N} coups',
    erreur: 'Erreur ! …Fb4 va clouer le Fou c3',
    mat: 'Le clouage …Fb4 a tout décidé.',
  },
  {
    id: 'piege-siberien', fiche: 'sm-siberien', vue: 'b',
    titre: 'Le piège sibérien', sous: 'Gambit Smith-Morra · mat en {N} coups',
    erreur: 'h3 chasse le Cavalier… mais …Cd4 attaque la Dame e2',
    mat: 'Il ne fallait pas prendre le Cavalier d4.',
  },
];

const FR = { N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' };
const sanFr = (s) => s.replace(/^[NBRQK]/, (c) => FR[c]).replace(/=([NBRQ])/, (_, c) => '=' + FR[c]);

// Rejoue la ligne du piège ; renvoie les coups (from, to, san FR, numéro) et l'indice du coup fautif.
export function preparer(v, fiche) {
  const toks = fiche.piege.ligne.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);
  const c = new Chess();
  const coups = [];
  let erreur = -1;
  for (const t of toks) {
    const faute = /\?/.test(t);
    const m = c.move(t.replace(/[?!]+$/, ''));
    const num = Math.ceil(c.history().length / 2);
    const label = (m.color === 'w' ? `${num}.` : `${num}…`) + sanFr(m.san);
    if (faute) erreur = coups.length;
    coups.push({ from: m.from, to: m.to, label: label + (faute ? '??' : ''), fen: c.fen(), avant: m.before });
  }
  if (!c.isCheckmate()) throw new Error(`${v.id} : la ligne ne finit pas sur un mat`);
  if (erreur < 0) throw new Error(`${v.id} : pas de coup fautif marqué`);
  const n = Math.ceil(c.history().length / 2);
  const roiMat = c.board().flat().find((p) => p && p.type === 'k' && p.color === c.turn()).square;
  return { coups, erreur, roiMat, sous: v.sous.replace('{N}', n), dernier: coups.at(-1).label };
}

// Chronologie (secondes) : intro, chaque coup (glissé + pause), pause longue sur l'erreur et le mat, fin.
function chronologie(p) {
  const ev = [];
  let t = 1.6;
  p.coups.forEach((_, i) => {
    ev.push({ i, debut: t });
    t += 0.3 + (i === p.erreur ? 2.4 : i === p.coups.length - 1 ? 2.6 : 0.45);
  });
  return { ev, finPlateau: t, total: t + 3 };
}

const page = (fiche) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Fraunces;src:url(${pathToFileURL(path.join(RACINE, 'site/fonts/fraunces-latin-wght-normal.woff2'))}) format('woff2');font-weight:100 900}
@font-face{font-family:Inst;src:url(${pathToFileURL(path.join(RACINE, 'site/fonts/instrument-sans-latin-wght-normal.woff2'))}) format('woff2');font-weight:100 900}
@font-face{font-family:Mono;src:url(${pathToFileURL(path.join(RACINE, 'site/fonts/jetbrains-mono-latin-wght-normal.woff2'))}) format('woff2');font-weight:100 900}
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1920px;overflow:hidden;background:#1B4332;font-family:Inst,sans-serif;color:#1F2A24;position:relative}
#haut{position:absolute;top:200px;left:80px;right:80px;color:#F5F1E8}
#titre{font-family:Fraunces,serif;font-weight:650;font-size:96px;line-height:1.05;letter-spacing:-1px}
#sous{margin-top:24px;font-size:46px;color:#B7CDB9;font-weight:500}
#feuille{position:absolute;left:0;right:0;top:560px;bottom:0;background:#F5F1E8;border-radius:56px 56px 0 0}
#plateau{position:absolute;left:100px;top:620px;width:880px;height:880px;border-radius:14px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.18)}
.c{position:absolute;width:110px;height:110px}
.p{position:absolute;width:110px;height:110px;background-size:100%;z-index:2}
#coup{position:absolute;top:1530px;left:100px;font-family:Mono;font-size:52px;font-weight:600;color:#1B4332}
#coup.faute{color:#B3261E}
#bulle{position:absolute;top:1620px;left:100px;right:100px;font-size:46px;line-height:1.25;font-weight:600;opacity:0}
#fin{position:absolute;inset:0;background:#1B4332;color:#F5F1E8;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;opacity:0;z-index:5;padding:0 90px}
#fin svg{width:180px;height:180px;stroke:#F5F1E8;fill:none;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
#fin h2{font-family:Fraunces,serif;font-size:96px;font-weight:650;margin-top:30px}
#fin p{font-size:46px;margin-top:28px;color:#DCE7DA;line-height:1.3}
#fin .url{margin-top:60px;background:#F5F1E8;color:#1B4332;font-family:Mono;font-weight:700;font-size:50px;padding:26px 48px;border-radius:24px;box-shadow:0 8px 0 #0F2A1F}
</style></head><body>
<div id="haut"><div id="titre"></div><div id="sous"></div></div>
<div id="feuille"></div><div id="plateau"></div><div id="coup"></div><div id="bulle"></div>
<div id="fin"><svg viewBox="0 0 24 24"><path d="M6 21h12M8.5 21c-.3-2.6.7-4.6 3-6.5l-3.2.7-1.8 1.3L5 14.2c.5-2.6 2.2-4.8 4.5-6.2L10 4.5l1.6 1.8C15.5 6.3 18 9.6 18 14v7"/><path d="M11 9.5h.01"/></svg>
<h2>BlitzRefute</h2><p>Apprends les pièges de tes ouvertures, et à ne plus tomber dedans.</p><div class="url">blitzrefute.com</div><p style="font-size:38px">Gratuit, sur téléphone et ordinateur</p></div>
<script>
const PIECES=${JSON.stringify(pathToFileURL(path.join(RACINE, 'site/pieces')).href)};
let D;
const col=(s,vue)=>{const f=s.charCodeAt(0)-97,r=+s[1]-1;return vue==='w'?{x:f*110,y:(7-r)*110}:{x:(7-f)*110,y:r*110}};
function plac(fen){const out=[];fen.split(' ')[0].split('/').forEach((row,ri)=>{let f=0;for(const ch of row){if(/\\d/.test(ch)){f+=+ch;continue}out.push({sq:String.fromCharCode(97+f)+(8-ri),code:(ch===ch.toUpperCase()?'w':'b')+ch.toUpperCase()});f++}});return out}
window.init=(d)=>{D=d;document.getElementById('titre').textContent=d.titre;document.getElementById('sous').textContent=d.sous};
const ease=(x)=>x<0?0:x>1?1:1-Math.pow(1-x,3);
window.frame=(t)=>{
  const {coups,erreur,roiMat,vue,ev,finPlateau,texteErreur}=D;
  let k=-1,prog=1;
  for(const e of ev){if(t>=e.debut){k=e.i;prog=ease((t-e.debut)/0.3)}}
  const fen=k<0?'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1':(prog<1?coups[k].avant:coups[k].fen);
  let h='';
  for(let f=0;f<8;f++)for(let r=0;r<8;r++){const sq=String.fromCharCode(97+f)+(r+1),p=col(sq,vue);let bg=(f+r)%2?'#EFEBDD':'#7A9A6C';
    if(k>=0&&(sq===coups[k].from||sq===coups[k].to))bg=k===erreur?((f+r)%2?'#F2B8B0':'#D9776B'):((f+r)%2?'#F4E7A1':'#C9C46A');
    if(k===coups.length-1&&prog>=1&&sq===roiMat)bg='#C2412F';
    h+='<div class="c" style="left:'+p.x+'px;top:'+p.y+'px;background:'+bg+'"></div>'}
  for(const pc of plac(fen)){let p=col(pc.sq,vue);
    if(prog<1&&pc.sq===coups[k].from){const q=col(coups[k].to,vue);p={x:p.x+(q.x-p.x)*prog,y:p.y+(q.y-p.y)*prog}}
    if(prog<1&&pc.sq===coups[k].to)continue;
    h+='<div class="p" style="left:'+p.x+'px;top:'+p.y+'px;background-image:url('+PIECES+'/'+pc.code+'.svg)"></div>'}
  document.getElementById('plateau').innerHTML=h;
  const cp=document.getElementById('coup');cp.textContent=k>=0?coups[k].label:'';cp.className=k===erreur?'faute':'';
  const b=document.getElementById('bulle');
  if(k===erreur){b.textContent=texteErreur;b.style.color='#B3261E';b.style.opacity=ease((t-ev[k].debut-0.3)/0.3)}
  else if(k===coups.length-1&&prog>=1){b.innerHTML='<span style="font-size:72px;font-family:Fraunces">Échec et mat !</span><br><span style="font-weight:500">'+D.texteMat+'</span>';b.style.color='#1B4332';b.style.opacity=1}
  else b.style.opacity=0;
  document.getElementById('fin').style.opacity=Math.min(1,Math.max(0,(t-finPlateau)/0.4));
};
</script></body></html>`;

async function rendre(navigateur, v, fiche, sortie) {
  const p = preparer(v, fiche);
  const ch = chronologie(p);
  const fichier = path.join(sortie, `.${v.id}.html`);
  writeFileSync(fichier, page(fiche));
  const pg = await navigateur.newPage({ viewport: { width: 1080, height: 1920 } });
  await pg.goto(pathToFileURL(fichier).href);
  await pg.evaluate(() => document.fonts.ready);
  await pg.evaluate((d) => window.init(d), { ...p, vue: v.vue, titre: v.titre, texteErreur: v.erreur, texteMat: v.mat, ev: ch.ev, finPlateau: ch.finPlateau });
  const mp4 = path.join(sortie, `${v.id}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-movflags', '+faststart', mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
  const fini = new Promise((ok, ko) => ff.on('close', (c) => (c ? ko(new Error('ffmpeg ' + c)) : ok())));
  const n = Math.round(ch.total * FPS);
  for (let f = 0; f < n; f++) {
    await pg.evaluate((t) => window.frame(t), f / FPS);
    const img = await pg.screenshot({ type: 'png' });
    if (!ff.stdin.write(img)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await fini;
  await pg.close();
  console.log(`${mp4} (${ch.total.toFixed(1)} s, ${p.sous})`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sortie = path.resolve(process.argv[2] || 'videos');
  const ids = process.argv.slice(3);
  mkdirSync(sortie, { recursive: true });
  const rep = JSON.parse(readFileSync(path.join(RACINE, 'site/data/repertoire.json'), 'utf8'));
  const nav = await chromium.launch();
  for (const v of VIDEOS.filter((x) => !ids.length || ids.includes(x.id))) {
    const fiche = rep.entries.find((e) => e.id === v.fiche);
    if (!fiche?.piege) throw new Error(`${v.id} : fiche ${v.fiche} sans piège`);
    await rendre(nav, v, fiche, sortie);
  }
  await nav.close();
}
