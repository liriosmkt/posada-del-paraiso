// Saca los colores dominantes (k-means) de un grupo de fotos clave, para armar la paleta.
// Uso: node scripts/paleta.js
const sharp = require('sharp'), path = require('path');
const R = path.join(__dirname, '..', 'assets', 'fotos-originales');
const PICKS = [
  'Entorno/20240212_200511.jpg', 'Entorno/20221007_185328 - copia.jpg', 'Entorno/Posada del paraiso 52.jpg',
  'Entorno/Posada del paraiso 57.jpg', 'Suite X2/Posada del paraiso 18.jpg', 'Suite X2/Posada del paraiso 21.jpg',
  'suite X1/30122022-DSC_0745.jpg', 'quincho salon desayuno/20230618_091057.jpg', 'Actividades-experiencias/IMG_20241103_094928.jpg',
];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
(async () => {
  const px = [];
  for (const p of PICKS) {
    const b = await sharp(path.join(R, p)).rotate().resize(60, 60, { fit: 'inside' }).removeAlpha().raw().toBuffer();
    for (let i = 0; i < b.length; i += 3) px.push([b[i], b[i + 1], b[i + 2]]);
  }
  const K = 10; let C = Array.from({ length: K }, (_, i) => px[Math.floor(i * px.length / K)].slice());
  for (let it = 0; it < 25; it++) {
    const s = C.map(() => [0, 0, 0, 0]);
    for (const p of px) {
      let bi = 0, bd = 1e9;
      C.forEach((c, i) => { const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2; if (d < bd) { bd = d; bi = i; } });
      s[bi][0] += p[0]; s[bi][1] += p[1]; s[bi][2] += p[2]; s[bi][3]++;
    }
    C = s.map((v, i) => v[3] ? [v[0] / v[3], v[1] / v[3], v[2] / v[3], v[3]] : C[i]);
  }
  C.sort((a, b) => b[3] - a[3]).forEach(c => console.log(hex(c.slice(0, 3)), (c[3] / px.length * 100).toFixed(1) + '%'));
})();
