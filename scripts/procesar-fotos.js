// Procesa las fotos elegidas: endereza, recorta, aplica un grado de color común
// y exporta AVIF + WebP + JPG en varios anchos, más un LQIP en base64.
// Los originales no se tocan. Uso: node scripts/procesar-fotos.js
const sharp = require('sharp');
const fs = require('fs'), path = require('path');

const SRC = path.join(__dirname, '..', 'assets', 'fotos-originales');
const OUT = path.join(__dirname, '..', 'fotos-web');
const MANIFEST = require('./fotos.json');
const WIDTHS = [480, 768, 960, 1600, 2400];

// Grado común "tarde serrana": un poco más cálido, contraste suave en medios,
// sombras apenas levantadas y saturación casi intacta. Cada foto puede ajustar
// su exposición (exp) y temperatura (warm) en fotos.json.
function grade(img, o = {}) {
  const warm = o.warm ?? 1, exp = o.exp ?? 1;
  return img
    .modulate({ brightness: exp, saturation: o.sat ?? 1.03 })
    .recomb([
      [1 + 0.035 * warm, 0.01, 0],
      [0, 1 + 0.008 * warm, 0],
      [0, 0.01, 1 - 0.04 * warm],
    ])
    .linear(o.contrast ?? 1.05, -(128 * ((o.contrast ?? 1.05) - 1)) + 4) // contraste suave + sombras arriba
    .gamma(o.gamma ?? 2.2, 2.2);
}

// "Carpeta#n" apunta a la foto n de la hoja de contacto de esa carpeta.
const AUD = require('../assets/auditoria/auditoria-fotos.json');
const resolve = s => {
  const m = /^(.+)#(\d+)$/.exec(s);
  if (!m) return s;
  const r = AUD.find(a => a.dir === m[1] && a.n === +m[2]);
  if (!r) throw new Error('No existe ' + s);
  return `${r.dir}/${r.file}`;
};
const ONLY = process.argv[2] ? new RegExp(process.argv[2]) : null;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const idxFile = path.join(OUT, 'index.json');
  const index = fs.existsSync(idxFile) ? JSON.parse(fs.readFileSync(idxFile, 'utf8')) : {};
  for (const name of Object.keys(index)) if (!MANIFEST[name]) delete index[name];
  for (const [name, o0] of Object.entries(MANIFEST)) {
    if (ONLY && !ONLY.test(name)) continue;
    const o = { ...o0, src: resolve(o0.src) };
    let img = sharp(path.join(SRC, o.src)).rotate(o.rotate || 0, { background: '#000' });
    if (o.rotate) {                       // tras enderezar, recorta los bordes vacíos
      const m = await sharp(path.join(SRC, o.src)).rotate().metadata();
      const sw = (m.orientation || 1) >= 5;
      const w = sw ? m.height : m.width, h = sw ? m.width : m.height;
      const a = Math.abs(o.rotate) * Math.PI / 180;
      const cw = Math.floor(w * Math.cos(a) - h * Math.sin(a)), ch = Math.floor(h * Math.cos(a) - w * Math.sin(a));
      const rw = Math.round(w * Math.cos(a) + h * Math.sin(a)), rh = Math.round(w * Math.sin(a) + h * Math.cos(a));
      img = sharp(await sharp(path.join(SRC, o.src)).rotate().rotate(o.rotate, { background: '#000' }).toBuffer())
        .extract({ left: Math.round((rw - cw) / 2), top: Math.round((rh - ch) / 2), width: cw, height: ch });
    } else img = sharp(path.join(SRC, o.src)).rotate();
    if (o.crop) {                         // crop en fracciones: [x, y, w, h]
      const m = await img.clone().toBuffer({ resolveWithObject: true });
      const W = m.info.width, H = m.info.height;
      img = sharp(m.data).extract({ left: Math.round(o.crop[0] * W), top: Math.round(o.crop[1] * H), width: Math.round(o.crop[2] * W), height: Math.round(o.crop[3] * H) });
    }
    const base = await grade(img, o).sharpen({ sigma: o.sharpen ?? 0.6 }).toBuffer({ resolveWithObject: true });
    const W = base.info.width, H = base.info.height;
    const max = o.max || 1600;               // solo las fotos a pantalla completa llegan a 2400
    const widths = WIDTHS.filter(w => w <= Math.min(W, max));
    if (!widths.length || (W < max && W - widths[widths.length - 1] > 200)) widths.push(Math.min(W, max));
    for (const w of [...new Set(widths)]) {
      const r = sharp(base.data).resize(w);
      await r.clone().avif({ quality: o.q || 52, effort: 5, chromaSubsampling: o.q ? '4:4:4' : '4:2:0' }).toFile(path.join(OUT, `${name}-${w}.avif`));
      await r.clone().webp({ quality: o.q ? Math.min(92, o.q + 14) : 74 }).toFile(path.join(OUT, `${name}-${w}.webp`));
      await r.clone().jpeg({ quality: o.q ? Math.min(90, o.q + 14) : 78, mozjpeg: true }).toFile(path.join(OUT, `${name}-${w}.jpg`));
    }
    const lqip = await sharp(base.data).resize(24).blur(1.2).webp({ quality: 40 }).toBuffer();
    index[name] = { w: W, h: H, widths: [...new Set(widths)].sort((a, b) => a - b), lqip: 'data:image/webp;base64,' + lqip.toString('base64'), alt: o.alt, did: o.did, src: o0.src };
    console.log(name, W + 'x' + H);
  }
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1));
})();
