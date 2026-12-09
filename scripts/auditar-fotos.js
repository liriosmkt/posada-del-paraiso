// Audita las fotos de assets/fotos-originales: resolución, orientación, peso,
// nitidez (varianza del Laplaciano), exposición y fotos casi iguales (dHash).
// Uso: node scripts/auditar-fotos.js  →  escribe assets/auditoria-fotos.json y hojas de contacto.
const sharp = require('sharp');
const fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..', 'assets', 'fotos-originales');
const OUT = path.join(__dirname, '..', 'assets', 'auditoria');
fs.mkdirSync(OUT, { recursive: true });

const LAPLACE = { width: 3, height: 3, kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0] };

async function analyze(file) {
  const img = sharp(file).rotate();               // respeta la orientación EXIF
  const meta = await sharp(file).metadata();
  const swap = (meta.orientation || 1) >= 5;
  const w = swap ? meta.height : meta.width, h = swap ? meta.width : meta.height;

  // Nitidez: Laplaciano sobre gris a 1000 px de lado mayor, para comparar fotos de distinto tamaño.
  const g = img.clone().resize(1000, 1000, { fit: 'inside' }).greyscale();
  // convolve recorta a 0..255: se suma un offset para no perder los negativos.
  const lap2 = await g.clone().convolve({ ...LAPLACE, offset: 128 }).raw().toBuffer();
  let s = 0, s2 = 0;
  for (const v of lap2) { const d = v - 128; s += d; s2 += d * d; }
  const n = lap2.length, sharpness = s2 / n - (s / n) ** 2;

  // Exposición: brillo medio y porcentaje de píxeles quemados / empastados.
  const px = await g.clone().raw().toBuffer();
  let sum = 0, hi = 0, lo = 0;
  for (const v of px) { sum += v; if (v >= 250) hi++; if (v <= 5) lo++; }
  const st = await img.clone().stats();

  // dHash 9x8 para detectar fotos casi iguales.
  const d = await img.clone().resize(9, 8, { fit: 'fill' }).greyscale().raw().toBuffer();
  let hash = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) hash += d[y * 9 + x] > d[y * 9 + x + 1] ? '1' : '0';

  return {
    w, h, long: Math.max(w, h), orient: w >= h ? 'horizontal' : 'vertical',
    kb: Math.round(fs.statSync(file).size / 1024),
    sharpness: Math.round(sharpness), brightness: Math.round(sum / px.length),
    clipHi: +(hi / px.length * 100).toFixed(1), clipLo: +(lo / px.length * 100).toFixed(1),
    sat: Math.round(st.channels.slice(0, 3).reduce((a, c) => a + c.stdev, 0) / 3),
    hash,
  };
}

const ham = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };

(async () => {
  const rows = [];
  for (const dir of fs.readdirSync(ROOT).filter(d => fs.statSync(path.join(ROOT, d)).isDirectory())) {
    for (const f of fs.readdirSync(path.join(ROOT, dir)).filter(f => /\.(jpe?g|png|webp|heic)$/i.test(f))) {
      try { rows.push({ dir, file: f, ...(await analyze(path.join(ROOT, dir, f))) }); }
      catch (e) { rows.push({ dir, file: f, error: String(e) }); }
    }
  }
  // Grupos de casi iguales (distancia de Hamming ≤ 6).
  rows.forEach((r, i) => {
    r.dupes = rows.filter((o, j) => j !== i && o.hash && r.hash && ham(r.hash, o.hash) <= 6).map(o => `${o.dir}/${o.file}`);
  });
  fs.writeFileSync(path.join(OUT, 'auditoria-fotos.json'), JSON.stringify(rows, null, 1));

  // Hojas de contacto por carpeta, con un número por foto para revisarlas a ojo.
  for (const dir of [...new Set(rows.map(r => r.dir))]) {
    const items = rows.filter(r => r.dir === dir && !r.error);
    const T = 300, cols = 5, rowsN = Math.ceil(items.length / cols);
    const tiles = await Promise.all(items.map(async (r, i) => {
      const thumb = await sharp(path.join(ROOT, dir, r.file)).rotate().resize(T, T, { fit: 'cover' }).toBuffer();
      const label = Buffer.from(`<svg width="${T}" height="26"><rect width="100%" height="100%" fill="black" opacity=".7"/><text x="6" y="18" font-size="15" font-family="Arial" fill="white">${i + 1} · ${r.long}px · nit ${r.sharpness}</text></svg>`);
      const tile = await sharp(thumb).composite([{ input: label, gravity: 'south' }]).toBuffer();
      return { input: tile, left: (i % cols) * T, top: Math.floor(i / cols) * T };
    }));
    await sharp({ create: { width: cols * T, height: rowsN * T, channels: 3, background: '#222' } })
      .composite(tiles).jpeg({ quality: 80 }).toFile(path.join(OUT, `hoja-${dir.replace(/\s+/g, '-')}.jpg`));
    items.forEach((r, i) => r.n = i + 1);
  }
  fs.writeFileSync(path.join(OUT, 'auditoria-fotos.json'), JSON.stringify(rows, null, 1));
  console.log(rows.length, 'fotos auditadas');
})();
