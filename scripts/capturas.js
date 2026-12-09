// Capturas de página completa en varios anchos con Playwright.
// Uso: node scripts/capturas.js http://localhost:5517/propuesta/ capturas/propuesta
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const sharp = require(path.join(__dirname, '..', 'node_modules', 'sharp'));
const URL = process.argv[2], OUT = process.argv[3] || 'capturas';
const SIZES = (process.argv[4] || '375x812,768x1024,1280x800,1920x1080').split(',').map(s => s.split('x').map(Number));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  for (const [w, h] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: w < 768, hasTouch: w < 768,
      // en una captura de página completa las animaciones ligadas al scroll quedan a medio
      // camino: se capturan con movimiento reducido para ver el estado final de cada bloque
      reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => m.type() === 'error' && errors.push(m.text()));
    await p.goto(URL, { waitUntil: 'networkidle' });
    await p.waitForTimeout(2800);                      // deja terminar la animación de llegada
    // content-visibility:auto no pinta lo que está lejos de la pantalla: para la captura se pinta todo
    await p.addStyleTag({ content: 'main>section{content-visibility:visible!important}' });
    // recorre la página para disparar lazy-load y animaciones de scroll
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += h / 2) { await p.evaluate(v => scrollTo(0, v), y); await p.waitForTimeout(120); }
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
    // Chromium deja en blanco lo que pasa de ~16 000 px en una sola captura:
    // se captura por tramos y se unen con sharp en una sola imagen de página completa.
    const full = await p.evaluate(() => document.documentElement.scrollHeight), S = 6000, parts = [];
    for (let y = 0; y < full; y += S) {
      parts.push({ input: await p.screenshot({ fullPage: true, clip: { x: 0, y, width: w, height: Math.min(S, full - y) } }), top: y, left: 0 });
    }
    await sharp({ create: { width: w, height: full, channels: 3, background: '#F1E8D6' } }).composite(parts).png().toFile(path.join(OUT, `${w}.png`));
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    console.log(w, 'overflow', overflow, errors.length ? 'ERRORES: ' + errors.join(' | ') : 'sin errores');
    await ctx.close();
  }
  await b.close();
})();
