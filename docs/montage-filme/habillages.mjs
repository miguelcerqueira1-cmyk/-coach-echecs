import { chromium } from '/home/user/-coach-echecs/node_modules/playwright/index.mjs';
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
const F = (f) => pathToFileURL('/home/user/-coach-echecs/site/fonts/' + f).href;
const OUT = process.argv[2];
const css = `@font-face{font-family:Fraunces;src:url(${F('fraunces-latin-wght-normal.woff2')});font-weight:100 900}
@font-face{font-family:Inst;src:url(${F('instrument-sans-latin-wght-normal.woff2')});font-weight:100 900}
@font-face{font-family:Mono;src:url(${F('jetbrains-mono-latin-wght-normal.woff2')});font-weight:100 900}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:transparent;font-family:Inst,sans-serif;color:#F5F1E8;position:relative;overflow:hidden}
.ombre{text-shadow:0 4px 24px rgba(0,0,0,.75),0 2px 4px rgba(0,0,0,.6)}
.haut{position:absolute;top:230px;left:70px;right:70px;text-align:center}
.titre{font-family:Fraunces,serif;font-weight:700;font-size:118px;line-height:1.02;letter-spacing:-1px}
.sous{font-size:50px;font-weight:600;margin-top:22px;color:#E3EADF}
.pill{display:inline-block;background:#F5F1E8;color:#1B4332;font-family:Mono;font-weight:700;font-size:58px;padding:18px 40px;border-radius:26px;box-shadow:0 8px 0 #0F2A1F,0 10px 40px rgba(0,0,0,.4)}
.pill.err{background:#E5484D;color:#fff;box-shadow:0 8px 0 #7A1E21,0 10px 40px rgba(0,0,0,.4)}
.pill.ok{background:#9BE0B4;color:#0D2A18;box-shadow:0 8px 0 #2D6A4F,0 10px 40px rgba(0,0,0,.4)}
.bas{position:absolute;bottom:430px;left:70px;right:70px;text-align:center}
.centre{position:absolute;top:0;bottom:0;left:60px;right:60px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}
.fin{position:absolute;inset:0;background:#1B4332;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 90px}
.fin svg{width:190px;height:190px;stroke:#F5F1E8;fill:none;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.fin h2{font-family:Fraunces,serif;font-size:104px;font-weight:700;margin-top:30px}
.fin p{font-size:48px;margin-top:28px;color:#DCE7DA;line-height:1.3}
.url{margin-top:64px;background:#F5F1E8;color:#1B4332;font-family:Mono;font-weight:700;font-size:54px;padding:28px 52px;border-radius:26px;box-shadow:0 8px 0 #0F2A1F}`;
const pages = {
  hook8: `<div class="centre ombre" style="top:1330px;bottom:auto;justify-content:flex-start"><div class="titre">Mat en 8 coups</div><div class="sous">Le piège de la Caro-Kann</div></div>`,
  m1: `<div class="haut"><span class="pill ">1.e4</span></div>`,
  m2: `<div class="haut"><span class="pill ">1.e4 c6</span></div>`,
  m3: `<div class="haut"><span class="pill ">1.e4 c6 2.d4</span></div>`,
  m4: `<div class="haut"><span class="pill ">1.e4 c6 2.d4 d5</span></div>`,
  c3a: `<div class="haut"><span class="pill ">3.Cc3</span></div>`,
  c3b: `<div class="haut"><span class="pill ">3.Cc3 dxe4</span></div>`,
  l3: `<div class="haut"><span class="pill ">4.Cxe4</span></div>`,
  l4: `<div class="haut"><span class="pill ">4…Cd7</span></div>`,
  n5: `<div class="haut"><span class="pill ">5.Cg5</span></div>`,
  n5b: `<div class="haut"><span class="pill ">5…Cgf6</span></div>`,
  n6: `<div class="haut"><span class="pill ">6.Fd3</span></div>`,
  n6b: `<div class="haut"><span class="pill err">6…h6 ?</span><div class="sous ombre" style="margin-top:34px">Il chasse le Cavalier… trop tôt</div></div>`,
  n7: `<div class="haut"><span class="pill ok">7.Ce6 !</span><div class="sous ombre" style="margin-top:34px">Le Cavalier se jette sur les pions</div></div>`,
  q2: `<div class="centre ombre"><div class="titre" style="font-size:130px">Tu le<br>prends ?</div></div>`,
  n7b: `<div class="haut"><span class="pill err">7…fxe6 ??</span></div>`,
  n8: `<div class="haut"><span class="pill ok">8.Fg6#</span></div>`,
  mat2: `<div class="haut ombre"><div class="titre">Échec et mat !</div></div><div class="bas ombre"><div class="sous" style="font-size:48px;line-height:1.3">Le pion h7 est parti en h6 :<br>plus rien ne peut prendre le Fou.</div></div>`,
  eclair: `<div class="centre ombre"><div class="titre" style="font-size:120px">Mat en<br>8 coups.</div><div class="sous" style="font-size:64px;margin-top:30px">Comment ?</div></div>`,
  accel: `<div class="haut ombre"><div class="sous" style="font-size:52px">Les 6 premiers coups,<br>en accéléré</div></div>`,
  fin: `<div class="fin"><svg viewBox="0 0 24 24"><path d="M6 21h12M8.5 21c-.3-2.6.7-4.6 3-6.5l-3.2.7-1.8 1.3L5 14.2c.5-2.6 2.2-4.8 4.5-6.2L10 4.5l1.6 1.8C15.5 6.3 18 9.6 18 14v7"/><path d="M11 9.5h.01"/></svg><h2>BlitzRefute</h2><p>Apprends les pièges de tes ouvertures, et à ne plus tomber dedans.</p><div class="url">blitzrefute.com</div><p style="font-size:40px">Gratuit, sur téléphone et ordinateur</p></div>`,
};
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
for (const [k, h] of Object.entries(pages)) {
  writeFileSync(`${OUT}/_p.html`, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${h}</body></html>`);
  await p.goto(pathToFileURL(`${OUT}/_p.html`).href);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: `${OUT}/${k}.png`, omitBackground: true });
}
await b.close();
