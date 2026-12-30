// Dessine les icônes (un fil rouge qui relie trois formes), sans dépendance.
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const BG = [28, 17, 16];
const RED = [255, 180, 168];
const DEEP = [180, 45, 40];
const out = (name) => new URL('../icons/' + name, import.meta.url);

// Le fil : deux courbes de Bézier, dans un repère de 512.
const curves = [
  [[150, 140], [420, 110], [400, 260], [256, 256]],
  [[256, 256], [112, 252], [92, 402], [362, 372]],
];
const points = curves.flatMap((c) =>
  Array.from({ length: 121 }, (_, i) => {
    const t = i / 120, u = 1 - t;
    return [0, 1].map((k) => u ** 3 * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t ** 3 * c[3][k]);
  }));

function pixel(x, y) {
  // Nœud 1 : cercle. Nœud 2 : carré arrondi. Nœud 3 : fleur à huit pétales.
  if (Math.hypot(x - 150, y - 140) < 52) return RED;
  const qx = Math.abs(x - 256) - 26, qy = Math.abs(y - 256) - 26;
  if (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) < 22) return RED;
  const dx = x - 362, dy = y - 372;
  if (Math.hypot(dx, dy) < 56 + 7 * Math.cos(8 * Math.atan2(dy, dx))) return RED;
  for (const [px, py] of points) if ((x - px) ** 2 + (y - py) ** 2 < 15 ** 2) return DEEP;
  return null;
}

function png(size, { scale = 1, round = false }) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const S = 3;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0, 0];
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const u = ((x + (sx + 0.5) / S) / size) * 512, v = ((y + (sy + 0.5) / S) / size) * 512;
          if (round) {
            const qx = Math.abs(u - 256) - 140, qy = Math.abs(v - 256) - 140;
            if (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) > 116) continue;
          }
          const c = pixel((u - 256) / scale + 256, (v - 256) / scale + 256) || BG;
          sum[0] += c[0]; sum[1] += c[1]; sum[2] += c[2]; sum[3]++;
        }
      }
      const i = y * (size * 4 + 1) + 1 + x * 4;
      for (let k = 0; k < 3; k++) raw[i + k] = sum[3] ? Math.round(sum[k] / sum[3]) : 0;
      raw[i + 3] = Math.round((sum[3] / (S * S)) * 255);
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const len = Buffer.alloc(4), crc = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

writeFileSync(out('icon-192.png'), png(192, { round: true }));
writeFileSync(out('icon-512.png'), png(512, { round: true }));
writeFileSync(out('maskable-512.png'), png(512, { scale: 0.82 }));
writeFileSync(out('apple-touch-icon.png'), png(180, { scale: 0.95 }));

const flower = Array.from({ length: 97 }, (_, i) => {
  const a = (i / 96) * 2 * Math.PI, r = 56 + 7 * Math.cos(8 * a);
  return `${(362 + r * Math.cos(a)).toFixed(1)},${(372 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');
writeFileSync(out('icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="116" fill="#1c1110"/><path d="M150 140C420 110 400 260 256 256S92 402 362 372" fill="none" stroke="#b42d28" stroke-width="30" stroke-linecap="round"/><g fill="#ffb4a8"><circle cx="150" cy="140" r="52"/><rect x="208" y="208" width="96" height="96" rx="22"/><polygon points="${flower}"/></g></svg>\n`);
console.log('Icônes créées.');
