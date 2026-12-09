// Lighthouse móvil sobre Chromium de Playwright (evita depender del Chrome del sistema).
// Uso: node scripts/lighthouse.js <url> <salida-sin-extension>
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [, , url, out = 'lighthouse-mobile'] = process.argv;
  const PORT = 9333;
  const b = await chromium.launch({ args: [`--remote-debugging-port=${PORT}`] });
  const { pathToFileURL } = require('url');
  const lighthouse = (await import(pathToFileURL(require.resolve('lighthouse/core/index.js')).href)).default;
  const r = await lighthouse(url, { port: PORT, output: ['json', 'html'], logLevel: 'error' }); // por defecto: móvil con red y CPU limitadas
  fs.writeFileSync(out + '.json', r.report[0]); fs.writeFileSync(out + '.html', r.report[1]);
  const L = r.lhr;
  for (const [k, v] of Object.entries(L.categories)) console.log(k.padEnd(16), Math.round(v.score * 100));
  for (const a of ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift', 'speed-index']) console.log(' ', a, L.audits[a].displayValue);
  for (const [k, a] of Object.entries(L.audits))
    if (a.score !== null && a.score < 0.9 && !['informative', 'notApplicable', 'manual'].includes(a.scoreDisplayMode)) console.log('  ✗', k, a.score, a.displayValue || '');
  await b.close();
})();
