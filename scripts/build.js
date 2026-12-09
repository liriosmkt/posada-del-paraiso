// Build: src/ → dist/
// - <x-pic n="foto" s="sizes" c="clase" eager></x-pic>  → <picture> con AVIF/WebP/JPG, srcset y LQIP
// - <x-gal n="a,b,c" label="..."></x-gal>               → tira de miniaturas que abren el lightbox
// Copia solo las fotos que se usan, más fuentes, íconos, robots y sitemap.
// Uso: node scripts/build.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), DIST = path.join(ROOT, 'dist');
const IDX = JSON.parse(fs.readFileSync(path.join(ROOT, 'fotos-web', 'index.json'), 'utf8'));
const used = new Set();
const attrs = s => Object.fromEntries([...s.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(m => [m[1], m[2] ?? true]));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function srcset(n, ext, max = Infinity) {
  const f = IDX[n];
  return f.widths.filter(w => w <= max).map(w => { used.add(`${n}-${w}.${ext}`); return `fotos-web/${n}-${w}.${ext} ${w}w`; }).join(', ');
}
function pic(a) {
  const n = a.n, f = IDX[n];
  if (!f) throw new Error('Foto inexistente: ' + n);
  const sizes = a.s || '100vw';
  const mid = f.widths.find(w => w >= 960) || f.widths[f.widths.length - 1];
  used.add(`${n}-${mid}.jpg`);
  const alt = a.alt === undefined ? f.alt : a.alt;     // alt="" explícito = decorativa
  const lazy = a.eager ? 'fetchpriority="high"' : 'loading="lazy"';
  const lq = a.eager ? '' : ` style="background-image:url(${f.lqip})"`;
  // mob="foto": recorte alternativo para pantallas verticales (dirección de arte)
  // defer: el JS completa srcset/src cuando hace falta (diapositivas que todavía no se ven)
  const d = a.defer ? 'data-' : '';
  const mob = a.mob ? ['avif', 'webp'].map(t => `<source media="(max-aspect-ratio: 3/4)" type="image/${t}" ${d}srcset="${srcset(a.mob, t)}" sizes="100vw">`).join('') : '';
  return `<picture${a.pc ? ` class="${a.pc}"` : ''}>${mob}<source type="image/avif" ${d}srcset="${srcset(n, 'avif')}" sizes="${sizes}"><source type="image/webp" ${d}srcset="${srcset(n, 'webp')}" sizes="${sizes}">` +
    `<img ${d}src="fotos-web/${n}-${mid}.jpg" alt="${esc(alt)}" width="${f.w}" height="${f.h}" ${a.defer ? '' : lazy + ' '}decoding="async"${a.c ? ` class="${a.c}"` : ''}${lq}></picture>`;
}
// <x-slides id="x1" n="a,b,c" s="sizes"></x-slides> → diapositivas que se cruzan; la primera carga sola, el resto a pedido
function slides(a) {
  const names = a.n.split(',').map(s => s.trim());
  return `<div class="slides" data-slides>` + names.map((n, i) => {
    const f = IDX[n]; if (!f) throw new Error('Foto inexistente: ' + n);
    return `<figure class="slide${i ? '' : ' is-on'}${f.h > f.w ? ' slide--tall' : ''}" data-lb="${a.id}" data-srcset="${srcset(n, 'webp')}" data-alt="${esc(f.alt)}" data-w="${f.w}" data-h="${f.h}">` +
      pic({ n, s: a.s || '(min-width: 900px) 60vw, 100vw', defer: i > 0 || undefined, eager: (a.eager && !i) || undefined }) + '</figure>';
  }).join('') + '</div>';
}
function gal(a) {
  const names = a.n.split(',').map(s => s.trim());
  const tags = a.t ? a.t.split('|') : [];
  const big = a.big ? a.big.split(',').map(Number) : [];
  const items = names.map((n, i) => {
    const f = IDX[n]; if (!f) throw new Error('Foto inexistente: ' + n);
    const tag = tags[i] ? `<span class="gal__tag" aria-hidden="true">${esc(tags[i])}</span>` : '';
    return `<li><button type="button" class="gal__btn" data-lb="${a.id}" data-i="${i}" data-srcset="${srcset(n, 'webp')}" data-alt="${esc(f.alt)}" data-w="${f.w}" data-h="${f.h}" aria-label="Ampliar foto: ${esc(f.alt)}">` +
      pic({ n, s: big.includes(i) ? (a.sb || a.s) : (a.s || '(min-width: 900px) 22vw, 60vw'), alt: '' }) + tag + '</button></li>';
  }).join('');
  return `<ul class="gal${a.c ? ' ' + a.c : ''}" aria-label="${esc(a.label)}">${items}</ul>`;
}

let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8')
  .replace(/<x-pic\s([^>]*)><\/x-pic>/g, (_, s) => pic(attrs(s)))
  .replace(/<x-gal\s([^>]*)><\/x-gal>/g, (_, s) => gal(attrs(s)))
  .replace(/<x-slides\s([^>]*)><\/x-slides>/g, (_, s) => slides(attrs(s)));
const v = Date.now().toString(36);
html = html.replace(/(styles\.css|main\.js)\?v=dev/g, `$1?v=${v}`);

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'fotos-web'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'index.html'), html);
for (const f of ['main.js', 'robots.txt', 'sitemap.xml', '_headers']) fs.copyFileSync(path.join(SRC, f), path.join(DIST, f));
// CSS minificado simple: sin comentarios ni espacios de más
fs.writeFileSync(path.join(DIST, 'styles.css'), fs.readFileSync(path.join(SRC, 'styles.css'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}').trim());
for (const f of used) fs.copyFileSync(path.join(ROOT, 'fotos-web', f), path.join(DIST, 'fotos-web', f));
for (const d of ['fonts', 'icons']) fs.cpSync(path.join(ROOT, d), path.join(DIST, d), { recursive: true });
fs.mkdirSync(path.join(DIST, 'img'), { recursive: true });
for (const f of ['logo-mask.webp', 'logo-emblema-mask.webp']) fs.copyFileSync(path.join(ROOT, 'img', f), path.join(DIST, 'img', f));
// posadadelparaiso.com.ar (Cloudflare Pages) sirve la raíz del repo: la página de la raíz es la misma que dist.
for (const f of ['index.html', 'main.js', 'styles.css', 'robots.txt', 'sitemap.xml', '_headers']) fs.copyFileSync(path.join(DIST, f), path.join(ROOT, f));

// controles: cada recurso local referenciado tiene que existir
// solo los srcset son listas separadas por comas; en src y href la coma es parte de la URL
const refs = [...html.matchAll(/(src|href|srcset|data-srcset|data-src)="([^"]+)"/g)].flatMap(m => (/srcset/.test(m[1]) ? m[2].split(',') : [m[2]]).map(s => s.trim().split(' ')[0]))
  .filter(r => r && !/^(https?:|mailto:|tel:|#|data:)/.test(r));
const missing = [...new Set(refs)].filter(r => !fs.existsSync(path.join(DIST, r.split('?')[0])));
const h1 = (html.match(/<h1[\s>]/g) || []).length;
console.log(`dist listo · ${used.size} archivos de foto · h1: ${h1} · faltan: ${missing.length ? missing.join(', ') : 'ninguno'}`);
if (missing.length || h1 !== 1) process.exit(1);
