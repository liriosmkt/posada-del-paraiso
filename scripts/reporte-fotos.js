// Arma REPORTE-FOTOS.md cruzando la auditoría (números) con las decisiones (criterio).
// Uso: node scripts/reporte-fotos.js
const fs = require('fs'), path = require('path');
const A = require('../assets/auditoria/auditoria-fotos.json');
const D = require('./decisiones-fotos.json');
const F = require('./fotos.json');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'src', 'index.html'), 'utf8');
// dónde quedó cada foto: nombre web y sección de la página (el id más cercano hacia arriba)
const where = name => {
  const i = HTML.search(new RegExp('[",]' + name + '[",]'));
  if (i < 0) return `\`${name}\` (procesada, sin usar)`;
  const ids = [...HTML.slice(0, i).matchAll(/<(?:section|article|header)[^>]*\sid="([^"]+)"/g)];
  return `\`${name}\` → #${ids.length ? ids[ids.length - 1][1] : 'top'}`;
};
const web = {};
for (const [name, o] of Object.entries(F)) (web[o.src] = web[o.src] || []).push(where(name));
const rows = A.map(a => ({ ...a, d: (D[a.dir] || {})[a.n] || ['sin decidir', ''], web: (web[a.dir + '#' + a.n] || []).join('<br>') }));
const tech = r => `${r.w}×${r.h} px, ${r.orient}, ${r.kb} KB, nitidez ${r.sharpness}`;
const list = st => rows.filter(r => r.d[0] === st).map(r => `| ${r.dir} | ${r.n} | \`${r.file}\` | ${tech(r)} | ${r.d[1]} | ${r.web || '—'} |`).join('\n');
const head = '| Carpeta | N.º | Archivo | Datos | Detalle | En la página |\n|---|---|---|---|---|---|\n';
const count = st => rows.filter(r => r.d[0] === st).length;

const md = `# Reporte de fotos

Fotos auditadas: **${rows.length}**, en 7 carpetas de \`assets/fotos-originales/\`.

| Estado | Fotos |
|---|---|
| Usadas tal cual, con el grado común | ${count('usada')} |
| Mejoradas | ${count('mejorada')} |
| Descartadas | ${count('descartada')} |
| Pendientes de una respuesta del dueño | ${count('pendiente')} |

## Cómo se auditó
Los números salen de \`scripts/auditar-fotos.js\`, que usa sharp:
- **Tamaño:** resolución en px, orientación (respetando el EXIF) y peso en KB.
- **Nitidez:** varianza del Laplaciano, medida sobre la foto reducida a 1000 px de lado mayor para comparar fotos de distinto tamaño. Por debajo de ~200 la foto se ve blanda o movida.
- **Exposición:** brillo medio y porcentaje de píxeles quemados (≥250) y empastados (≤5).
- **Fotos casi iguales:** dHash con una distancia de Hamming de 6 o menos.

La elección final se hizo mirando cada foto en las hojas de contacto de \`assets/auditoria/\`. El número de cada foto en esas hojas es la columna N.º.

**Reglas de descarte:**
- Menos de ~1200 px en el lado mayor. Entre 1150 y 1200 px se aceptan solo como detalle chico.
- Borrosa o movida.
- Muy oscura o quemada sin arreglo.
- Duplicada.
- No muestra lo que el huésped va a encontrar.
- El hero pide 2000 px como mínimo.

## Usadas, con el grado común
${head}${list('usada')}

## Mejoradas
Todas las fotos llevan el mismo grado de color, "tarde serrana": un poco más cálido, contraste suave y sombras apenas levantadas. A todas se les aplica además un enfoque suave. Las de esta lista tuvieron un arreglo extra.

${head}${list('mejorada')}

## Descartadas
${head}${list('descartada')}

## Pendientes
${head}${list('pendiente')}

## Lo que falta en las fotos
Ninguna foto muestra estas cosas:
- Las caminatas.
- La biblioteca del salón, que el dueño pidió mencionar.
- Un atardecer nítido sobre el lago.
- Las plantas del parque con su nombre: molles, espinillos, piquillines, romeros y jazmines. Las lavandas sí aparecen.

Las fotos de la Doble D2 son pocas y blandas: conviene sacarlas de nuevo.
`;
fs.writeFileSync(path.join(__dirname, '..', 'REPORTE-FOTOS.md'), md);
console.log('ok', rows.filter(r => r.d[0] === 'sin decidir').length, 'sin decidir');
