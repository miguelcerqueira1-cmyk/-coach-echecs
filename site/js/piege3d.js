// Moments en 3D (14 déc.) : le piège (ou la punition) d'une leçon rejoué sur un échiquier en verre, comme celui
// de l'utilisateur (cases dépolies et transparentes sur tissu sombre ; pièces sculptées « A Beautiful Game »,
// MaterialX Project / ASWF, Ed Mackey, CC BY 4.0, en verre blanc plein et verre fumé : data/pieces-3d.json).
// - three.js et les pièces ne sont chargés qu'à la première utilisation (exclus du pré-cache, puis gardés par sw.js).
// - Aucune image n'est dessinée quand rien ne bouge (batterie) ; glisser = tourner (à l'arrêt).
// - Lecteur (retour de l'utilisateur) : lecture / pause, coup précédent / suivant (la pièce revient vraiment en
//   arrière), début / fin, bande des coups qui défile (fautif en rouge, suite en vert) ; le texte change à chaque coup.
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
// pilote (vidéos de scripts/videos-tiktok.mjs seulement) : pas de film automatique ; l'objet reçoit les commandes
// du plateau (aller à un coup, jouer, caméra, ralenti) et les pièces prises éclatent en morceaux de verre.
export async function rejouer3D({ san, marked = -1, debut = 0, camp = 'w', titre = '', piege = true, texte = '', pilote = null }) {
  const el = document.createElement('div');
  el.className = 'p3d';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', titre || L('Le piège en 3D', 'The trap in 3D'));
  const ico = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ICO = {
    debut: ico('<path d="M6 5v14"/><path class="plein" d="M19 5l-9 7 9 7z"/>'),
    prec: ico('<path d="M15 5l-7 7 7 7"/>'),
    jouer: ico('<path class="plein" d="M8 5l11 7-11 7z"/>'),
    pause: ico('<path d="M8 5v14M16 5v14"/>'),
    suiv: ico('<path d="M9 5l7 7-7 7"/>'),
    fin: ico('<path d="M18 5v14"/><path class="plein" d="M5 5l9 7-9 7z"/>'),
  };
  el.innerHTML = `<div class="p3d-haut"><div class="p3d-titre"></div><button type="button" data-p3d-fermer>${L('Fermer', 'Close')}</button></div>
    <div class="p3d-charge" data-p3d-charge>${L('Préparation du plateau…', 'Setting up the board…')}</div>
    <div class="p3d-bas"><div class="p3d-bulle" data-p3d-bulle aria-live="polite"></div>
      <div class="p3d-coups" data-p3d-coups></div>
      <div class="p3d-ctrl" data-p3d-ctrl>
        <button type="button" data-p3d-debut aria-label="${L('Au début', 'To the start')}">${ICO.debut}</button>
        <button type="button" data-p3d-prec aria-label="${L('Coup précédent', 'Previous move')}">${ICO.prec}</button>
        <button type="button" class="p3d-jouer" data-p3d-lecture></button>
        <button type="button" data-p3d-suiv aria-label="${L('Coup suivant', 'Next move')}">${ICO.suiv}</button>
        <button type="button" data-p3d-der aria-label="${L('À la fin', 'To the end')}">${ICO.fin}</button>
      </div></div>`;
  el.querySelector('.p3d-titre').textContent = titre;
  document.body.append(el);
  document.documentElement.classList.add('p3d-ouvert');
  const q = (s) => el.querySelector(s);
  const bulle = q('[data-p3d-bulle]');
  const dire = (t, s = '', cls = '') => { bulle.innerHTML = ''; const b = document.createElement('b'); b.textContent = t; if (cls) b.className = cls; const p = document.createElement('span'); p.textContent = s; bulle.append(b, p); };
  let fini = false;
  const fermer = () => { if (fini) return; fini = true; arreter(); el.remove(); document.documentElement.classList.remove('p3d-ouvert'); removeEventListener('keydown', clavier); };
  const clavier = (e) => {
    if (e.key === 'Escape') fermer();
    else if (e.key === 'ArrowLeft') el.querySelector('[data-p3d-prec]:not([hidden])')?.click();
    else if (e.key === 'ArrowRight') el.querySelector('[data-p3d-suiv]:not([hidden])')?.click();
  };
  addEventListener('keydown', clavier);
  q('[data-p3d-fermer]').addEventListener('click', fermer);
  let arreter = () => {};

  let T, GEO;
  const sansLecteur = () => { q('[data-p3d-ctrl]').hidden = true; q('[data-p3d-coups]').hidden = true; };
  try { [T, GEO] = await charger(); } catch { dire(L('3D indisponible', '3D unavailable'), L('Le plateau en 3D n’a pas pu être chargé (connexion ?).', 'The 3D board could not be loaded (connection?).')); sansLecteur(); q('[data-p3d-charge]').remove(); return false; }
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
  const n = san.length;
  // etape = nombre de coups joués ; lecture = film en cours ; accel = une action attend : tout est instantané.
  let vitesse = 1, anims = [], idRendu = 0, glisse = false, accel = false, lecture = false, gen = 0, etape = 0, roiTombe = null;
  let file = Promise.resolve(), attente = 0, reveilPause = null, tourne = false;
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const placer = () => { camera.position.set(cam.cible.x + Math.sin(cam.theta) * Math.sin(cam.phi) * cam.dist, cam.cible.y + Math.cos(cam.phi) * cam.dist, cam.cible.z + Math.cos(cam.theta) * Math.sin(cam.phi) * cam.dist); camera.lookAt(cam.cible); };
  const reveiller = () => { if (!idRendu && !fini) idRendu = requestAnimationFrame(boucle); };
  function boucle(now) {
    idRendu = 0;
    for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; const t = Math.min(1, (now - a.t0) / a.duree); a.pas(t); if (t >= 1) { anims.splice(i, 1); a.fin(); } }
    placer(); renderer.render(scene, camera);
    if (anims.length || glisse) reveiller();
  }
  const animer = (duree, pas) => new Promise((fin) => { if (accel || fini) { pas(1); fin(); return; } anims.push({ t0: performance.now(), duree: (reduit ? duree * 0.5 : duree) * vitesse, pas, fin }); reveiller(); });
  // Pause du film, interrompue dès qu'on appuie sur un bouton.
  const pause = (ms) => new Promise((r) => {
    if (!lecture || fini) { r(); return; }
    const t = setTimeout(() => { reveilPause = null; r(); }, reduit ? ms * 0.5 : ms);
    reveilPause = () => { clearTimeout(t); reveilPause = null; r(); };
  });
  const stopCamera = () => { anims = anims.filter((a) => { if (!a.cam) return true; a.fin(); return false; }); };
  function bouger(vers, ms) {
    stopCamera();
    const de = { theta: cam.theta, phi: cam.phi, dist: cam.dist, c: cam.cible.clone() };
    if (reduit) { Object.assign(cam, { theta: vers.theta, phi: vers.phi, dist: vers.dist }); if (vers.c) cam.cible.copy(vers.c); reveiller(); return Promise.resolve(); }
    if (fini) return Promise.resolve();
    return new Promise((fin) => { anims.push({ t0: performance.now(), duree: ms, cam: true, fin, pas: (t) => { const e = ease(t); cam.theta = de.theta + (vers.theta - de.theta) * e; cam.phi = de.phi + (vers.phi - de.phi) * e; cam.dist = de.dist + (vers.dist - de.dist) * e; if (vers.c) cam.cible.lerpVectors(de.c, vers.c, e); } }); reveiller(); });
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
    const enl = prise && pilote ? briser(prise) : prise ? animer(520, (t) => { const e = ease(t); prise.position.y = 0.01 + Math.sin(Math.PI * e) * 0.9; prise.scale.setScalar(1 - e); }).then(() => scene.remove(prise)) : null;
    await Promise.all([deplacer(g, pos(r.from), pos(r.to), haut ?? 0.55 + pos(r.from).distanceTo(pos(r.to)) * 0.1), enl]);
    if (r.isKingsideCastle?.() || r.isQueensideCastle?.()) {
      const rg = r.from[1]; const [de, vers] = r.isKingsideCastle() ? ['h' + rg, 'f' + rg] : ['a' + rg, 'd' + rg];
      const t = pieces.get(de); pieces.delete(de); pieces.set(vers, t); await deplacer(t, pos(de), pos(vers), 0.4);
    }
    if (r.promotion) { scene.remove(g); const n = piece(r.promotion, r.color); n.position.copy(pos(r.to)); scene.add(n); pieces.set(r.to, n); }
    return r;
  }
  // Pièce prise qui éclate en morceaux de verre (vidéos seulement).
  function briser(g) {
    scene.remove(g);
    const mat = g.userData.mesh?.material || verres.w;
    const geo = new T.TetrahedronGeometry(0.13);
    const bouts = Array.from({ length: 26 }, (_, k) => {
      const m = new T.Mesh(geo, mat); m.castShadow = true;
      m.position.set(g.position.x + (Math.random() - 0.5) * 0.5, 0.2 + Math.random() * 1.1, g.position.z + (Math.random() - 0.5) * 0.5);
      const a = (k / 26) * Math.PI * 2;
      m.userData.v = new T.Vector3(Math.cos(a) * (1 + Math.random() * 2), 2 + Math.random() * 2.5, Math.sin(a) * (1 + Math.random() * 2));
      m.userData.p0 = m.position.clone(); m.scale.setScalar(0.6 + Math.random() * 0.9); m.userData.s0 = m.scale.x;
      scene.add(m); return m;
    });
    return animer(1100, (t) => bouts.forEach((m) => {
      const d = t * 1.1;
      m.position.set(m.userData.p0.x + m.userData.v.x * d, Math.max(0.02, m.userData.p0.y + m.userData.v.y * d - 6 * d * d), m.userData.p0.z + m.userData.v.z * d);
      m.rotation.set(d * 9, d * 7, 0); m.scale.setScalar(m.userData.s0 * (1 - t * t));
    })).then(() => bouts.forEach((m) => scene.remove(m)));
  }
  function teinte(g, couleur, force) { const m = g?.userData.mesh; if (!m) return; if (!force && !m.userData.propre) return; if (!m.userData.propre) { m.material = m.material.clone(); m.userData.propre = true; } m.material.emissive = lin(couleur); m.material.emissiveIntensity = force; }

  // --- Lecteur : un état par nombre de coups joués (etape), une file d'actions (jamais deux coups à la fois).
  const coups = q('[data-p3d-coups]');
  coups.innerHTML = san.map((s, i) => `<button type="button" data-p3d-coup="${i + 1}" class="${i === marked ? 'err' : marked >= 0 && i > marked ? 'ok' : ''}">${i % 2 === 0 ? `<i>${i / 2 + 1}.</i>` : ''}${L(sanFr(s), s)}</button>`).join('');
  const coupTxt = (i) => `${plyTxt(i)}${L(sanFr(san[i]), san[i])}`;
  function legende() {
    if (!etape) return [titre, L('Regarde bien.', 'Watch closely.'), ''];
    const i = etape - 1;
    const voir = piege ? L('Tu vois le piège ? Regarde la suite.', 'Can you see the trap? Watch what follows.') : L('Tu vois la punition ? Regarde la suite.', 'Can you see the punishment? Watch what follows.');
    if (etape === n) {
      if (jeu.isCheckmate()) return [L('Échec et mat !', 'Checkmate!'), texte, 'ok'];
      if (i === marked) return [L(`${coupTxt(i)} ? Erreur !`, `${coupTxt(i)}? Mistake!`), texte, 'err'];
      return [piege ? L('Le piège', 'The trap') : L('La punition', 'The punishment'), texte, 'ok'];
    }
    if (i === marked) return [L(`${coupTxt(i)} ? Erreur !`, `${coupTxt(i)}? Mistake!`), voir, 'err'];
    if (marked >= 0 && i > marked) return [coupTxt(i), '', 'ok'];
    return [coupTxt(i), '', ''];
  }
  function maj() {
    const [t, s, c] = legende(); dire(t, s, c);
    coups.querySelectorAll('.actuel').forEach((b) => b.classList.remove('actuel'));
    const b = coups.querySelector(`[data-p3d-coup="${etape}"]`);
    if (b) { b.classList.add('actuel'); coups.scrollTo({ left: b.offsetLeft - coups.clientWidth / 2 + b.offsetWidth / 2, behavior: reduit ? 'auto' : 'smooth' }); } else coups.scrollTo({ left: 0 });
    q('[data-p3d-debut]').disabled = q('[data-p3d-prec]').disabled = etape === 0;
    q('[data-p3d-suiv]').disabled = q('[data-p3d-der]').disabled = etape === n;
    const lb = q('[data-p3d-lecture]');
    lb.innerHTML = lecture ? ICO.pause : ICO.jouer;
    lb.setAttribute('aria-label', lecture ? L('Pause', 'Pause') : etape === n ? L('Rejouer', 'Replay') : L('Lecture', 'Play'));
  }
  function teintes() {
    for (const g of pieces.values()) teinte(g, '#000000', 0);
    if (!etape) return;
    const der = jeu.history({ verbose: true }).at(-1);
    const i = etape - 1;
    if (i === marked) teinte(pieces.get(der.to), '#C0392B', 0.55);
    else if (marked >= 0 && i > marked) teinte(pieces.get(der.to), '#7FC49A', 0.3);
  }
  async function tomber() {
    const tr = jeu.turn();
    const sq = jeu.board().flat().find((c) => c && c.type === 'k' && c.color === tr)?.square;
    const roi = sq && pieces.get(sq);
    if (!roi) return;
    roiTombe = roi; teinte(roi, '#C0392B', 0.4);
    // Il ne tombe que vers une case voisine vide (jamais à travers une pièce) : d'abord en ligne droite, en diagonale
    // seulement si les deux cases qui la bordent sont vides. Sinon (mat étouffé) il vacille et penche à peine.
    const f = 'abcdefgh'.indexOf(sq[0]), rg = Number(sq[1]);
    const libre = (dx, dz) => { const ff = f + dx, rr = rg - dz; return ff >= 0 && ff < 8 && rr >= 1 && rr <= 8 && !jeu.get('abcdefgh'[ff] + rr); };
    const centre = (dx, dz) => Math.abs(f + dx - 3.5) + Math.abs(rg - dz - 4.5);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([x, z]) => libre(x, z))
      .concat([[1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([x, z]) => libre(x, z) && libre(x, 0) && libre(0, z)))
      .sort((a, b) => centre(...a) - centre(...b));
    if (dirs.length) {
      const [dx, dz] = dirs[0]; const k = dx && dz ? Math.SQRT1_2 : 1;
      await animer(800, (t) => { const e = ease(t) * 1.3; roi.rotation.z = -dx * k * e; roi.rotation.x = dz * k * e; roi.position.y = 0.01 + (e / 1.3) * 0.2; });
    } else {
      await animer(900, (t) => { const v = Math.sin(t * Math.PI * 4) * (1 - t) * 0.12 + ease(t) * 0.12; roi.rotation.z = v; });
    }
  }
  async function avancer() {
    if (etape >= n) return;
    const dernier = etape === n - 1;
    await jouer(san[etape], dernier ? 1.4 : undefined);
    etape++; teintes(); maj();
    if (dernier && jeu.isCheckmate()) await tomber();
  }
  async function reculer() {
    if (etape <= 0) return;
    if (roiTombe) { roiTombe.rotation.set(0, 0, 0); roiTombe.position.y = 0.01; roiTombe = null; }
    const r = jeu.undo();
    etape--;
    let g = pieces.get(r.to); pieces.delete(r.to);
    if (r.promotion) { scene.remove(g); g = piece('p', r.color); g.position.copy(pos(r.to)); scene.add(g); }
    pieces.set(r.from, g);
    const tout = [deplacer(g, pos(r.to), pos(r.from), 0.55 + pos(r.from).distanceTo(pos(r.to)) * 0.1)];
    if (r.isKingsideCastle?.() || r.isQueensideCastle?.()) {
      const rg = r.from[1]; const [de, vers] = r.isKingsideCastle() ? ['h' + rg, 'f' + rg] : ['a' + rg, 'd' + rg];
      const t = pieces.get(vers); pieces.delete(vers); pieces.set(de, t); tout.push(deplacer(t, pos(vers), pos(de), 0.4));
    }
    const priseSq = r.isEnPassant?.() ? r.to[0] + r.from[1] : r.captured ? r.to : null;
    if (priseSq) {
      const p = piece(r.captured, r.color === 'w' ? 'b' : 'w'); p.position.copy(pos(priseSq)); p.scale.setScalar(0.001); scene.add(p); pieces.set(priseSq, p);
      tout.push(animer(520, (t) => p.scale.setScalar(Math.max(0.001, ease(t)))));
    }
    teintes(); maj();
    await Promise.all(tout);
  }
  async function allerA(k) { // sans animation (début, fin, appui sur un coup)
    const avant = accel; accel = true;
    installer(); roiTombe = null; etape = 0;
    for (let i = 0; i < k; i++) await jouer(san[i]);
    etape = k; teintes(); maj();
    if (k === n && jeu.isCheckmate()) await tomber();
    accel = avant; reveiller();
  }
  const enFile = (f) => { attente++; file = file.then(f).catch(() => {}).finally(() => { attente--; if (!attente) accel = false; }); return file; };
  function arreterLecture() { lecture = false; gen++; reveilPause?.(); maj(); }
  // Action de l'utilisateur : le film s'arrête, ce qui bouge encore se termine tout de suite.
  function manuel(f) {
    arreterLecture();
    accel = attente > 0;
    anims.splice(0).forEach((a) => { if (!a.cam) a.pas(1); a.fin(); });
    enFile(f);
    // Vue d'ensemble bien centrée (garde l'angle choisi au doigt).
    bouger({ theta: tourne ? cam.theta : sens + 0.3, phi: 0.78, dist: cam.base, c: new T.Vector3(0, -0.3, 0) }, 700);
  }
  async function pasLecture() {
    const i = etape; if (i >= n) return;
    const to = jeu.moves({ verbose: true }).find((m) => m.san === san[i])?.to;
    if (i === marked && to) await bouger({ theta: sens + 0.5, phi: 0.66, dist: cam.base * 0.8, c: pos(to).setY(0) }, 800);
    else if (i === n - 1 && i > marked && to) await bouger({ theta: sens + 1.05, phi: 0.95, dist: cam.base * 0.55, c: pos(to).setY(0.3) }, 900);
    await avancer();
  }
  // Temps de lecture après le coup i (plus long sur l'erreur, rapide sur les coups déjà vus dans la leçon).
  const delai = (i) => (i === marked ? 3200 : i < debut ? 500 : 1300);
  async function lire() {
    const id = ++gen;
    if (etape >= n) { await enFile(() => allerA(0)); if (id !== gen) return; Object.assign(cam, { theta: sens - 0.25, phi: 0.82, dist: cam.base }); cam.cible.set(0, -0.3, 0); }
    lecture = true; tourne = false; maj();
    if (etape === 0) bouger({ theta: sens + 0.3, phi: 0.78, dist: cam.base }, 6000);
    while (lecture && id === gen && etape < n && !fini) {
      await enFile(pasLecture);
      if (!lecture || id !== gen) return;
      if (etape < n) await pause(delai(etape - 1));
    }
    if (lecture && id === gen && !fini) {
      lecture = false; maj();
      bouger({ theta: sens + 0.45, phi: 0.74, dist: cam.base * 0.92, c: new T.Vector3(0, -0.3, 0) }, 3500);
    }
  }

  // Glisser pour tourner autour (après le film)
  let depart = null;
  el.addEventListener('pointerdown', (e) => { if (lecture || e.target.closest('button, .p3d-bas, .p3d-haut')) return; stopCamera(); tourne = true; depart = { x: e.clientX, y: e.clientY, theta: cam.theta, phi: cam.phi }; glisse = true; reveiller(); });
  el.addEventListener('pointermove', (e) => { if (!depart) return; cam.theta = depart.theta - (e.clientX - depart.x) * 0.008; cam.phi = Math.min(1.3, Math.max(0.35, depart.phi - (e.clientY - depart.y) * 0.006)); });
  const lacher = () => { depart = null; glisse = false; };
  el.addEventListener('pointerup', lacher); el.addEventListener('pointercancel', lacher);
  function taille() {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    cam.base = Math.max(14, 5.4 / (Math.tan(18 * Math.PI / 180) * (w / h)));
    if (!lecture) cam.dist = Math.min(cam.dist, cam.base);
    reveiller();
  }
  const ro = new ResizeObserver(taille); ro.observe(el);
  taille();
  q('[data-p3d-debut]').addEventListener('click', () => manuel(() => allerA(0)));
  q('[data-p3d-prec]').addEventListener('click', () => manuel(reculer));
  q('[data-p3d-suiv]').addEventListener('click', () => manuel(avancer));
  q('[data-p3d-der]').addEventListener('click', () => manuel(() => allerA(n)));
  q('[data-p3d-lecture]').addEventListener('click', () => { if (lecture) arreterLecture(); else lire(); });
  coups.addEventListener('click', (e) => { const b = e.target.closest('[data-p3d-coup]'); if (b) manuel(() => allerA(Number(b.dataset.p3dCoup))); });
  installer(); maj();
  Object.assign(cam, { theta: sens - 0.25, phi: 0.82, dist: cam.base }); cam.cible.set(0, -0.3, 0); reveiller();
  if (pilote) {
    Object.assign(pilote, {
      allerA: (k) => allerA(k), avancer: () => avancer(), bouger, pos: (sq) => pos(sq), cam, sens, T,
      jouer: (m) => jouer(m), teinteCase: (sq, c, f) => teinte(pieces.get(sq), c, f),
      base: () => cam.base, ralenti: (f) => { vitesse = f; }, jeu: () => jeu,
      vise: (k) => jeu.moves({ verbose: true }).find((m) => m.san === san[k])?.to,
      placer: (v) => { Object.assign(cam, { theta: v.theta, phi: v.phi, dist: v.dist }); if (v.c) cam.cible.copy(v.c); reveiller(); },
      // Flèche posée sur le plateau (vidéos) : couleur = code des flèches de l'appli ; apparaît en glissant.
      fleche: (de, vers, couleur = '#2D6A4F', ms = 350) => {
        const a = pos(de), b = pos(vers), d = a.distanceTo(b), lg = Math.max(0.1, d - 0.55);
        const forme = new T.Shape();
        const w = 0.13, tw = 0.36, tl = 0.5, corps = lg - tl;
        forme.moveTo(-w, 0); forme.lineTo(-w, corps); forme.lineTo(-tw, corps); forme.lineTo(0, lg); forme.lineTo(tw, corps); forme.lineTo(w, corps); forme.lineTo(w, 0); forme.closePath();
        const m = new T.Mesh(new T.ShapeGeometry(forme), new T.MeshBasicMaterial({ color: lin(couleur), transparent: true, opacity: 0, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(b.x - a.x, -(b.z - a.z)) * -1;
        const dir = b.clone().sub(a).normalize();
        m.position.set(a.x + dir.x * 0.3, 0.035, a.z + dir.z * 0.3); m.renderOrder = 5; m.userData.fleche = true; scene.add(m);
        m.scale.y = 0.01;
        return animer(ms, (t) => { const e = ease(t); m.material.opacity = 0.86 * e; m.scale.y = 0.01 + 0.99 * e; });
      },
      // Case lumineuse (anneau carré) : la case clé d'un coup.
      lumiere: (sq, couleur = '#9BE0B4') => {
        const p = pos(sq);
        const m = new T.Mesh(new T.PlaneGeometry(0.96, 0.96), new T.MeshBasicMaterial({ color: lin(couleur), transparent: true, opacity: 0, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.02, p.z); m.renderOrder = 4; m.userData.fleche = true; scene.add(m);
        return animer(300, (t) => { m.material.opacity = 0.55 * t; });
      },
      effacer: () => { scene.children.filter((o) => o.userData.fleche).forEach((o) => scene.remove(o)); reveiller(); },
    });
    return true;
  }
  lire().catch(() => { dire(L('3D indisponible', '3D unavailable'), ''); sansLecteur(); });
  return true;
}
