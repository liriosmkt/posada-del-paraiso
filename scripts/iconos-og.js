// Favicons en todos los tamaños y la imagen para compartir (Open Graph 1200×630).
// Uso: node scripts/iconos-og.js
const sharp = require('sharp'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'icons');
const CAL = { r: 241, g: 232, b: 214, alpha: 1 }, TINTA = [31, 26, 21];

async function inkLogo(file, w) {               // el logo es blanco con transparencia: se pinta en tinta
  const a = await sharp(path.join(ROOT, 'img', file)).resize(w).extractChannel('alpha').toBuffer();
  const m = await sharp(a).metadata();
  return sharp({ create: { width: m.width, height: m.height, channels: 3, background: { r: TINTA[0], g: TINTA[1], b: TINTA[2] } } })
    .joinChannel(a).png().toBuffer();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const s of [16, 32, 48, 180, 192, 512]) {
    const pad = s <= 48 ? 0.06 : 0.16;
    const logo = await inkLogo('logo-emblema.png', Math.round(s * (1 - pad * 2)));
    const lm = await sharp(logo).metadata();
    const name = s === 180 ? 'apple-touch-icon.png' : `favicon-${s}.png`;
    await sharp({ create: { width: s, height: s, channels: 4, background: CAL } })
      .composite([{ input: logo, left: Math.round((s - lm.width) / 2), top: Math.round((s - lm.height) / 2) }])
      .png().toFile(path.join(OUT, name));
  }
  fs.writeFileSync(path.join(OUT, 'site.webmanifest'), JSON.stringify({
    name: 'Posada del Paraíso', short_name: 'Posada del Paraíso', lang: 'es-AR',
    icons: [{ src: '/icons/favicon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icons/favicon-512.png', sizes: '512x512', type: 'image/png' }],
    theme_color: '#1F1A15', background_color: '#F1E8D6', display: 'browser',
  }, null, 1));

  // Open Graph: la foto del hero, con un velo abajo y el logo en cal.
  const hero = path.join(ROOT, 'fotos-web', 'atardecer-lavandas-pileta-sierras-2400.jpg');
  const veil = Buffer.from(`<svg width="1200" height="630"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset=".45" stop-color="#140f0a" stop-opacity="0"/><stop offset="1" stop-color="#140f0a" stop-opacity=".72"/></linearGradient></defs>
    <rect width="1200" height="630" fill="url(#g)"/>
    <text x="60" y="566" font-family="Georgia, serif" font-size="30" fill="#F1E8D6">Solo adultos · Las Rabonas, Traslasierra</text></svg>`);
  const logoA = await sharp(path.join(ROOT, 'img', 'logo.png')).resize(300).toBuffer();
  await sharp(hero).resize(1200, 630, { fit: 'cover', position: 'center' })
    .composite([{ input: veil }, { input: logoA, left: 54, top: 340 }])
    .jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(OUT, 'og-posada-del-paraiso.jpg'));
  console.log('ok');
})();
