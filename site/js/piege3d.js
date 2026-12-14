// Moments en 3D (14 déc.) : le piège (ou la punition) d'une leçon rejoué sur un échiquier en verre, comme celui
// de l'utilisatrice (cases dépolies et transparentes sur tissu sombre ; pièces sculptées « A Beautiful Game »,
// MaterialX Project / ASWF, Ed Mackey, CC BY 4.0, en verre blanc plein et verre fumé : data/pieces-3d.json).
// - three.js et les pièces ne sont chargés qu'à la première utilisation (exclus du pré-cache, puis gardés par sw.js).
// - Aucune image n'est dessinée quand rien ne bouge (batterie) ; « Passer » saute à la fin ; glisser = tourner.
// - Repli : sans WebGL, ou si le réglage « Moments en 3D » est coupé, le bouton n'apparaît pas (disponible3D).
// - Les coups viennent de la fiche (vérifiée par Stockfish) et sont rejoués par chess.js ; rien n'est inventé.

import { Chess } from '../vendor/chess.js';
import { sanFr } from './analysis.js';
import { langue } from './i18n.js';
import { loadSettings } from './storage.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);

let webgl = null;
export function disponible3D() {
  if (loadSettings().moments3d === false) return false;
  if (webgl === null) {
    try { const c = document.createElement('canvas'); webgl = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { webgl = false; }
  }
  return webgl;
}

let charge = null;
function charger() {
  charge ||= Promise.all([import('../vendor/three.module.js'), fetch('./data/pieces-3d.json').then((r) => { if (!r.ok) throw new Error(`pieces-3d ${r.status}`); return r.json(); })])
    .catch((e) => { charge = null; throw e; });
  return charge;
}

const plyTxt = (i) => `${Math.floor(i / 2) + 1}${i % 2 === 0 ? '.' : '…'}`;

// Rejoue `san` (ligne complète depuis la position de départ). `marked` = indice du coup fautif, `debut` = premiers
// coups joués vite (déjà vus dans la leçon), `camp` = couleur du joueur (la caméra se place de son côté).
export async function rejouer3D({ san, marked = -1, debut = 0, camp = 'w', titre = '', piege = true, texte = '' }) {
  const el = document.createElement('div');
  el.className = 'p3d';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', titre || L('Le piège en 3D', 'The trap in 3D'));
  el.innerHTML = `<div class="p3d-haut"><div class="p3d-titre"></div><button type="button" class="p3d-passer" data-p3d-passer>${L('Passer', 'Skip')}</button></div>
    <div class="p3d-charge" data-p3d-charge>${L('Préparation du plateau…', 'Setting up the board…')}</div>
    <div class="p3d-bas"><div class="p3d-bulle" data-p3d-bulle aria-live="polite"></div>
      <div class="p3d-fin" data-p3d-fin hidden><button type="button" data-p3d-revoir>${L('Revoir', 'Replay')}</button><button type="button" class="p3d-second" data-p3d-fermer>${L('Fermer', 'Close')}</button></div></div>`;
  el.querySelector('.p3d-titre').textContent = titre;
  document.body.append(el);
  document.documentElement.classList.add('p3d-ouvert');
  const q = (s) => el.querySelector(s);
  const bulle = q('[data-p3d-bulle]');
  const dire = (t, s = '', cls = '') => { bulle.innerHTML = ''; const b = document.createElement('b'); b.textContent = t; if (cls) b.className = cls; const p = document.createElement('span'); p.textContent = s; bulle.append(b, p); };
  let fini = false;
  const fermer = () => { if (fini) return; fini = true; arreter(); el.remove(); document.documentElement.classList.remove('p3d-ouvert'); removeEventListener('keydown', clavier); };
  const clavier = (e) => { if (e.key === 'Escape') fermer(); };
  addEventListener('keydown', clavier);
  q('[data-p3d-fermer]').addEventListener('click', fermer);
  let arreter = () => {};

  let T, GEO;
  try { [T, GEO] = await charger(); } catch { dire(L('3D indisponible', '3D unavailable'), L('Le plateau en 3D n’a pas pu être chargé (connexion ?).', 'The 3D board could not be loaded (connection?).')); q('[data-p3d-fin]').hidden = false; q('[data-p3d-revoir]').hidden = true; q('[data-p3d-passer]').hidden = true; q('[data-p3d-charge]').remove(); return false; }
  if (fini) return true;
  q('[data-p3d-charge]').remove();

  const mobile = matchMedia('(max-width: 700px)').matches;
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { webgl = false; fermer(); return false; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  el.prepend(renderer.domElement);
  const lin = (c) => new T.Color(c);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36, 1, 0.1, 100);

  // Reflets : petite pièce lumineuse transformée en carte d'environnement.
  const env = new T.Scene();
  env.add(new T.Mesh(new T.BoxGeometry(40, 40, 40), new T.MeshBasicMaterial({ color: lin('#1a2a20'), side: T.BackSide })));
  const panneau = (w, h, c, x, y, z, ry = 0, rx = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: lin(c), side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); env.add(m); };
  panneau(16, 8, '#ffffff', 0, 19, 0, 0, Math.PI / 2); panneau(10, 12, '#fff3dc', -19, 6, 0, Math.PI / 2); panneau(6, 10, '#cfe7d8', 19, 4, 6, -Math.PI / 2);
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.03).texture;
  scene.add(new T.HemisphereLight(lin('#fff6e6'), lin('#0d1a12'), 1.4));
  const soleil = new T.DirectionalLight(lin('#fff1dc'), 2.6);
  soleil.position.set(-5, 12, 6); soleil.castShadow = true; soleil.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(soleil.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); soleil.shadow.bias = -0.0008;
  scene.add(soleil);

  // Tissu, plaque de verre, pieds, cases dépolies
  const tissu = new T.Mesh(new T.CircleGeometry(30, 64), new T.MeshStandardMaterial({ color: lin('#14241A'), roughness: 0.95 }));
  tissu.rotation.x = -Math.PI / 2; tissu.position.y = -0.42; tissu.receiveShadow = true; scene.add(tissu);
  const dalle = new T.Mesh(new T.BoxGeometry(9.6, 0.14, 9.6), new T.MeshPhysicalMaterial({ color: lin('#e8f2ee'), roughness: 0.04, transparent: true, opacity: 0.22, clearcoat: 1, envMapIntensity: 2.2 }));
  dalle.position.y = -0.09; scene.add(dalle);
  const piedMat = new T.MeshStandardMaterial({ color: lin('#9aa3a0'), roughness: 0.6 });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => { const p = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.26, 24), piedMat); p.position.set(x * 4.4, -0.3, z * 4.4); scene.add(p); });
  const depoli = new T.MeshPhysicalMaterial({ color: lin('#f4f4f1'), roughness: 0.7, transparent: true, opacity: 0.72, envMapIntensity: 0.9 });
  const caseGeo = new T.BoxGeometry(1, 0.012, 1);
  for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) { if ((f + r) % 2 === 0) continue; const m = new T.Mesh(caseGeo, depoli); m.position.set(f - 3.5, -0.012, 3.5 - r); m.receiveShadow = true; scene.add(m); }

  // Pièces
  const verres = {
    w: new T.MeshPhysicalMaterial({ color: lin('#f7f7f3'), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.3 }),
    b: new T.MeshPhysicalMaterial({ color: lin('#59625e'), roughness: 0.42, clearcoat: 0.6, transparent: true, opacity: 0.94, envMapIntensity: 1.6 }),
  };
  const geos = {};
  const dec = (s, Type) => { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Type(u.buffer); };
  function geometrie(t) {
    if (geos[t]) return geos[t];
    const g = GEO[t];
    const qp = dec(g.pos, Int16Array), n = dec(g.nor, Int8Array), idx = dec(g.idx, Uint16Array);
    const pos = new Float32Array(qp.length), nor = new Float32Array(n.length);
    for (let i = 0; i < qp.length; i++) { const c = i % 3; pos[i] = g.mn[c] + ((qp[i] + 32768) / 65535) * (g.mx[c] - g.mn[c]); nor[i] = n[i] / 127; }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setIndex(new T.BufferAttribute(idx, 1));
    geo.translate(-(g.mn[0] + g.mx[0]) / 2, -g.mn[1], -(g.mn[2] + g.mx[2]) / 2); geo.scale(8.2, 8.2, 8.2);
    return (geos[t] = geo);
  }
  function piece(type, couleur) {
    const g = new T.Group();
    const m = new T.Mesh(geometrie(type), verres[couleur]); m.castShadow = true;
    if (type === 'n') m.rotation.y = couleur === 'w' ? -Math.PI / 2 : Math.PI / 2;
    g.add(m); g.userData.mesh = m;
    return g;
  }
  const pos = (sq) => new T.Vector3('abcdefgh'.indexOf(sq[0]) - 3.5, 0.01, 3.5 - (Number(sq[1]) - 1));
  const pieces = new Map();
  let jeu;
  function installer() {
    for (const g of pieces.values()) scene.remove(g);
    pieces.clear(); scene.children.filter((o) => o.userData.trait).forEach((o) => scene.remove(o));
    jeu = new Chess();
    jeu.board().forEach((ligne) => ligne.forEach((c) => { if (!c) return; const g = piece(c.type, c.color); g.position.copy(pos(c.square)); scene.add(g); pieces.set(c.square, g); }));
  }

  // Rendu à la demande
  const cam = { theta: 0, phi: 0.8, dist: 14, cible: new T.Vector3(0, -0.3, 0), base: 14 };
  const sens = camp === 'b' ? Math.PI : 0;
  let anims = [], idRendu = 0, glisse = false, saut = false, enCours = false;
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const placer = () => { camera.position.set(cam.cible.x + Math.sin(cam.theta) * Math.sin(cam.phi) * cam.dist, cam.cible.y + Math.cos(cam.phi) * cam.dist, cam.cible.z + Math.cos(cam.theta) * Math.sin(cam.phi) * cam.dist); camera.lookAt(cam.cible); };
  const reveiller = () => { if (!idRendu && !fini) idRendu = requestAnimationFrame(boucle); };
  function boucle(now) {
    idRendu = 0;
    for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; const t = Math.min(1, (now - a.t0) / a.duree); a.pas(t); if (t >= 1) { anims.splice(i, 1); a.fin(); } }
    placer(); renderer.render(scene, camera);
    if (anims.length || glisse) reveiller();
  }
  const animer = (duree, pas) => new Promise((fin) => { if (saut || fini) { pas(1); fin(); return; } anims.push({ t0: performance.now(), duree: reduit ? duree * 0.5 : duree, pas, fin }); reveiller(); });
  const pause = (ms) => (saut || fini ? Promise.resolve() : new Promise((r) => setTimeout(r, reduit ? ms * 0.5 : ms)));
  function bouger(vers, ms) {
    const de = { theta: cam.theta, phi: cam.phi, dist: cam.dist, c: cam.cible.clone() };
    if (reduit) { Object.assign(cam, { theta: vers.theta, phi: vers.phi, dist: vers.dist }); if (vers.c) cam.cible.copy(vers.c); reveiller(); return Promise.resolve(); }
    return animer(ms, (t) => { const e = ease(t); cam.theta = de.theta + (vers.theta - de.theta) * e; cam.phi = de.phi + (vers.phi - de.phi) * e; cam.dist = de.dist + (vers.dist - de.dist) * e; if (vers.c) cam.cible.lerpVectors(de.c, vers.c, e); });
  }
  arreter = () => { anims = []; if (idRendu) cancelAnimationFrame(idRendu); idRendu = 0; ro.disconnect(); renderer.dispose(); pm.dispose(); };

  async function deplacer(g, a, b, haut) {
    await animer(420 + a.distanceTo(b) * 50, (t) => { const e = ease(t); g.position.lerpVectors(a, b, e); g.position.y = 0.01 + Math.sin(Math.PI * e) * haut; });
    await animer(150, (t) => { g.position.y = 0.01 + Math.sin(Math.PI * t) * 0.05; });
  }
  async function jouer(m, haut) {
    const r = jeu.move(m);
    const g = pieces.get(r.from);
    const priseSq = r.isEnPassant?.() ? r.to[0] + r.from[1] : r.captured ? r.to : null;
    const prise = priseSq ? pieces.get(priseSq) : null;
    if (priseSq) pieces.delete(priseSq);
    pieces.delete(r.from); pieces.set(r.to, g);
    const enl = prise ? animer(520, (t) => { const e = ease(t); prise.position.y = 0.01 + Math.sin(Math.PI * e) * 0.9; prise.scale.setScalar(1 - e); }).then(() => scene.remove(prise)) : null;
    await Promise.all([deplacer(g, pos(r.from), pos(r.to), haut ?? 0.55 + pos(r.from).distanceTo(pos(r.to)) * 0.1), enl]);
    if (r.isKingsideCastle?.() || r.isQueensideCastle?.()) {
      const rg = r.from[1]; const [de, vers] = r.isKingsideCastle() ? ['h' + rg, 'f' + rg] : ['a' + rg, 'd' + rg];
      const t = pieces.get(de); pieces.delete(de); pieces.set(vers, t); await deplacer(t, pos(de), pos(vers), 0.4);
    }
    if (r.promotion) { scene.remove(g); const n = piece(r.promotion, r.color); n.position.copy(pos(r.to)); scene.add(n); pieces.set(r.to, n); }
    return r;
  }
  function teinte(g, couleur, force) { const m = g?.userData.mesh; if (!m) return; if (!m.userData.propre) { m.material = m.material.clone(); m.userData.propre = true; } m.material.emissive = lin(couleur); m.material.emissiveIntensity = force; }

  async function film() {
    enCours = true; saut = false; q('[data-p3d-fin]').hidden = true; q('[data-p3d-passer]').hidden = false;
    installer();
    Object.assign(cam, { theta: sens - 0.25, phi: 0.82, dist: cam.base }); cam.cible.set(0, -0.3, 0);
    dire(titre, L('Regarde bien.', 'Watch closely.')); reveiller();
    bouger({ theta: sens + 0.3, phi: 0.78, dist: cam.base }, 6000);
    const n = san.length;
    for (let i = 0; i < n; i++) {
      if (fini) return;
      const vite = i < debut;
      if (i === marked) {
        await bouger({ theta: sens + 0.5, phi: 0.66, dist: cam.base * 0.8, c: pos(jeu.moves({ verbose: true }).find((m) => m.san === san[i])?.to || 'e4').setY(0) }, 800);
        const r = await jouer(san[i]);
        teinte(pieces.get(r.to), '#C0392B', 0.55);
        dire(L(`${plyTxt(i)}${sanFr(san[i])} ? Erreur !`, `${plyTxt(i)}${san[i]}? Mistake!`), '', 'err');
        await pause(1300);
        if (i < n - 1) { dire(piege ? L('Tu vois le piège ?', 'Can you see the trap?') : L('Tu vois la punition ?', 'Can you see the punishment?'), L('Regarde la suite.', 'Watch what follows.')); await pause(1500); }
        teinte(pieces.get(r.to), '#C0392B', 0);
        continue;
      }
      await pause(vite ? 120 : 280);
      const dernier = i === n - 1;
      if (dernier && i > marked) { const to = jeu.moves({ verbose: true }).find((m) => m.san === san[i])?.to; if (to) await bouger({ theta: sens + 1.05, phi: 0.95, dist: cam.base * 0.55, c: pos(to).setY(0.3) }, 900); }
      const r = await jouer(san[i], dernier ? 1.4 : undefined);
      if (i > marked && marked >= 0) teinte(pieces.get(r.to), '#7FC49A', 0.3);
      if (!dernier && i > marked && marked >= 0) dire(`${plyTxt(i)}${L(sanFr(san[i]), san[i])}`, '');
    }
    if (jeu.isCheckmate()) {
      const tr = jeu.turn();
      const sqRoi = jeu.board().flat().find((c) => c && c.type === 'k' && c.color === tr)?.square;
      const roi = sqRoi && pieces.get(sqRoi);
      if (roi) { teinte(roi, '#C0392B', 0.4); await animer(700, (t) => { const e = ease(t); roi.rotation.z = -e * 1.3; roi.position.y = 0.01 + e * 0.18; }); }
      dire(L('Échec et mat !', 'Checkmate!'), texte, 'ok');
    } else {
      dire(piege ? L('Le piège', 'The trap') : L('La punition', 'The punishment'), texte, 'ok');
    }
    await bouger({ theta: cam.theta + Math.PI * 1.1, phi: 0.8, dist: cam.base * 0.8, c: cam.cible.clone().setY(-0.2) }, 6000);
    q('[data-p3d-fin]').hidden = false; q('[data-p3d-passer]').hidden = true; enCours = false;
  }

  // Glisser pour tourner autour (après le film)
  let depart = null;
  el.addEventListener('pointerdown', (e) => { if (enCours || e.target.closest('button')) return; depart = { x: e.clientX, y: e.clientY, theta: cam.theta, phi: cam.phi }; glisse = true; reveiller(); });
  el.addEventListener('pointermove', (e) => { if (!depart) return; cam.theta = depart.theta - (e.clientX - depart.x) * 0.008; cam.phi = Math.min(1.3, Math.max(0.35, depart.phi - (e.clientY - depart.y) * 0.006)); });
  const lacher = () => { depart = null; glisse = false; };
  el.addEventListener('pointerup', lacher); el.addEventListener('pointercancel', lacher);
  function taille() {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    cam.base = Math.max(14, 5.4 / (Math.tan(18 * Math.PI / 180) * (w / h)));
    if (!enCours) cam.dist = Math.min(cam.dist, cam.base);
    reveiller();
  }
  const ro = new ResizeObserver(taille); ro.observe(el);
  taille();
  q('[data-p3d-passer]').addEventListener('click', () => { saut = true; anims.splice(0).forEach((a) => { a.pas(1); a.fin(); }); });
  q('[data-p3d-revoir]').addEventListener('click', () => film());
  film().catch(() => { dire(L('3D indisponible', '3D unavailable'), ''); q('[data-p3d-fin]').hidden = false; });
  return true;
}
