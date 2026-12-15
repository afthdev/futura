import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve(import.meta.dirname, '../public/icons');
fs.mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// 16x16 pixel grid for Futura romantic pixel diamond ring emblem
// S = golden sparkle, D = bright diamond, P = rose diamond facet, G = bright gold band, H = shaded gold band
const RING_MASK = [
  '................',
  '................',
  '...S..DDDD..S...',
  '.....DDDDDD.....',
  '......PPPP......',
  '.......DD.......',
  '.....GGGGGG.....',
  '....GG....GH....',
  '...GG......HH...',
  '...GG......HH...',
  '...GG......HH...',
  '....GG....HH....',
  '.....GGGGHH.....',
  '......HHHH......',
  '................',
  '................',
];

function renderFuturaIcon(size, maskable) {
  const rgba = Buffer.alloc(size * size * 4);
  const cornerR = maskable ? 0 : size * 0.22;
  const inset = maskable ? size * 0.14 : 0;
  const gridSpan = size - inset * 2;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;

      let alpha = 255;
      if (cornerR > 0) {
        const rx = Math.max(cornerR - x, 0, x - (size - 1 - cornerR));
        const ry = Math.max(cornerR - y, 0, y - (size - 1 - cornerR));
        const d = Math.hypot(rx, ry);
        if (d > cornerR) alpha = 0;
        else if (d > cornerR - 1.2) alpha = Math.round(((cornerR - d) / 1.2) * 255);
      }
      if (alpha === 0) continue;

      // Stepped pixel plum-rose sunset bands
      const band = Math.floor((y / size) * 16);
      let r = 59;
      let g = 21;
      let b = 39;
      if (band >= 5 && band < 10) {
        r = 100;
        g = 39;
        b = 66;
      } else if (band >= 10 && band < 14) {
        r = 158;
        g = 72;
        b = 91;
      } else if (band >= 14) {
        r = 216;
        g = 146;
        b = 130;
      }

      // Crisp pixel ring centered inside safe zone
      const gx = Math.floor(((x - inset) / gridSpan) * 16);
      const gy = Math.floor(((y - inset) / gridSpan) * 16);
      const cell = gx >= 0 && gx < 16 && gy >= 0 && gy < 16 ? RING_MASK[gy][gx] : '.';
      if (cell === 'D') {
        r = 255;
        g = 253;
        b = 249;
      } else if (cell === 'P') {
        r = 248;
        g = 200;
        b = 220;
      } else if (cell === 'S') {
        r = 255;
        g = 230;
        b = 148;
      } else if (cell === 'G') {
        r = 246;
        g = 205;
        b = 120;
      } else if (cell === 'H') {
        r = 206;
        g = 142;
        b = 58;
      }

      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = alpha;
    }
  }

  return encodePng(size, size, rgba);
}

const targets = [
  { file: 'icon-192.png', size: 192, maskable: false },
  { file: 'icon-512.png', size: 512, maskable: false },
  { file: 'icon-maskable-192.png', size: 192, maskable: true },
  { file: 'icon-maskable-512.png', size: 512, maskable: true },
  { file: 'apple-touch-icon.png', size: 180, maskable: false },
];

for (const t of targets) {
  const png = renderFuturaIcon(t.size, t.maskable);
  fs.writeFileSync(path.join(outDir, t.file), png);
}

console.log(`Generated ${targets.length} Futura pixel PWA icons in ${outDir}`);
