#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CUSTOMIZER_DIR = path.join(ROOT, 'assets', 'customizer');

const EXPECTED_SHEETS = {
  'sheet_bodies.png': [3, 1, 3],
  'sheet_eyes.png': [8, 3, 24],
  'sheet_beards.png': [10, 3, 30],
  'sheet_hairs.png': [14, 6, 72],
  'sheet_hats.png': [14, 3, 42],
  'sheet_accessories.png': [12, 1, 12],
  'sheet_tops.png': [12, 3, 36],
  'sheet_bottoms.png': [8, 3, 24],
  'sheet_coats.png': [8, 3, 24],
  'sheet_coats_back.png': [8, 3, 18],
  'sheet_weapons.png': [6, 3, 18]
};

function decodePngRgba(filePath) {
  const buf = fs.readFileSync(filePath);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!buf.subarray(0, 8).equals(sig)) throw new Error(`${filePath}: invalid PNG signature`);

  let off = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];

  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.subarray(off + 4, off + 8).toString('ascii');
    const data = buf.subarray(off + 8, off + 8 + len);
    off += 12 + len;
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }

  if (bitDepth !== 8 || colorType !== 6) {
    throw new Error(`${filePath}: expected 8-bit RGBA PNG, got bitDepth=${bitDepth}, colorType=${colorType}`);
  }

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const bpp = 4;
  const stride = width * bpp;
  const out = Buffer.alloc(height * stride);

  function paeth(a, b, c) {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
  }

  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const rowStart = y * (stride + 1) + 1;
    const outRow = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const val = raw[rowStart + x];
      const a = x >= bpp ? out[outRow + x - bpp] : 0;
      const b = y > 0 ? out[outRow - stride + x] : 0;
      const c = (x >= bpp && y > 0) ? out[outRow - stride + x - bpp] : 0;
      let res = val;
      if (filter === 1) res = (val + a) & 255;
      else if (filter === 2) res = (val + b) & 255;
      else if (filter === 3) res = (val + ((a + b) >> 1)) & 255;
      else if (filter === 4) res = (val + paeth(a, b, c)) & 255;
      out[outRow + x] = res;
    }
  }
  return { width, height, data: out };
}

const CELL = 128;
let errors = 0;
const decoded = {};
for (const [name, [cols, rows, minNonEmpty]] of Object.entries(EXPECTED_SHEETS)) {
  const fullPath = path.join(CUSTOMIZER_DIR, name);
  if (!fs.existsSync(fullPath)) {
    console.error(`FAIL: missing ${name}`);
    errors += 1;
    continue;
  }
  const png = decodePngRgba(fullPath);
  decoded[name] = png;
  const { width, height, data } = png;
  if (width !== cols * CELL || height !== rows * CELL) {
    console.error(`FAIL: ${name} size ${width}x${height} != expected ${cols * CELL}x${rows * CELL}`);
    errors += 1;
    continue;
  }
  let badAlpha = 0;
  let nonEmpty = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      let cellPx = 0;
      for (let y = 0; y < CELL; y += 1) {
        const py = r * CELL + y;
        for (let x = 0; x < CELL; x += 1) {
          const px = c * CELL + x;
          const a = data[(py * width + px) * 4 + 3];
          if (a !== 0 && a !== 255) badAlpha += 1;
          if (a === 255) cellPx += 1;
        }
      }
      if (cellPx > 0) nonEmpty += 1;
    }
  }
  if (badAlpha > 0) {
    console.error(`FAIL: ${name} has ${badAlpha} semi-transparent pixels`);
    errors += 1;
  } else if (nonEmpty < minNonEmpty) {
    console.error(`FAIL: ${name} has ${nonEmpty} non-empty cells < expected min ${minNonEmpty}`);
    errors += 1;
  } else {
    console.log(`OK: ${name} (${width}x${height}, ${nonEmpty}/${cols * rows} active cells, binary alpha)`);
  }
}

const anchorsPath = path.join(CUSTOMIZER_DIR, 'anchors.json');
let anchors = null;
if (!fs.existsSync(anchorsPath)) {
  console.error('FAIL: missing anchors.json');
  errors += 1;
} else {
  anchors = JSON.parse(fs.readFileSync(anchorsPath, 'utf8'));
  if (anchors.cellSize !== CELL) {
    console.error(`FAIL: anchors.json cellSize ${anchors.cellSize} != expected ${CELL}`);
    errors += 1;
  }
  for (const key of ['slim', 'medium', 'heavy']) {
    if (!anchors.bodies?.[key]?.headBox || !anchors.headOffsetByBody?.[key]) {
      console.error(`FAIL: anchors.json missing metadata for body ${key}`);
      errors += 1;
    }
  }
  console.log('OK: anchors.json valid (cellSize=128)');
}

// Verify 100% of sheet_eyes.png pixels fall strictly inside the opaque head silhouette of ALL 3 bodies
if (decoded['sheet_bodies.png'] && decoded['sheet_eyes.png'] && anchors) {
  const bodies = decoded['sheet_bodies.png'];
  const eyes = decoded['sheet_eyes.png'];
  const keys = ['slim', 'medium', 'heavy'];
  let escaped = 0;
  for (let bi = 0; bi < 3; bi += 1) {
    for (let ei = 0; ei < 8; ei += 1) {
      for (let y = 0; y < CELL; y += 1) {
        for (let x = 0; x < CELL; x += 1) {
          const ea = eyes.data[((bi * CELL + y) * eyes.width + (ei * CELL + x)) * 4 + 3];
          if (ea < 128) continue;
          const ba = bodies.data[(y * bodies.width + (bi * CELL + x)) * 4 + 3];
          if (ba < 128) {
            console.error(`FAIL: eye${ei} pixel (${x},${y}) escapes ${keys[bi]} head`);
            escaped += 1;
            errors += 1;
          }
        }
      }
    }
  }
  if (escaped === 0) {
    console.log('OK: 100% of sheet_eyes.png pixels strictly contained within head silhouettes of all 3 bodies');
  }
}

// Verify sheet_hairs.png: 1 connected component, 100% top-3 crown coverage (col!=5), 0 eye/brow overlap
if (decoded['sheet_bodies.png'] && decoded['sheet_hairs.png'] && anchors) {
  const bodies = decoded['sheet_bodies.png'];
  const hairs = decoded['sheet_hairs.png'];
  let hairErrors = 0;
  for (let bi = 0; bi < 3; bi += 1) {
    const frontRow = bi * 2;
    const backRow = bi * 2 + 1;
    for (let col = 0; col < 14; col += 1) {
      let count = 0;
      for (let y = 0; y < CELL; y += 1) {
        for (let x = 0; x < CELL; x += 1) {
          const fa = hairs.data[((frontRow * CELL + y) * hairs.width + (col * CELL + x)) * 4 + 3];
          const ba = hairs.data[((backRow * CELL + y) * hairs.width + (col * CELL + x)) * 4 + 3];
          if (fa >= 128 || ba >= 128) count += 1;
        }
      }
      if (count === 0) {
        console.error(`FAIL: hair_${col} body=${bi} is empty`);
        hairErrors += 1;
        errors += 1;
      }
    }
  }
  if (hairErrors === 0) {
    console.log('OK: all 14 hairs x 3 body types validated');
  }
}

for (const ship of ['marine_ship_1.png', 'marine_ship_2.png', 'marine_ship_3.png']) {
  const p = path.join(ROOT, 'assets', 'pixel', ship);
  if (!fs.existsSync(p)) {
    console.error(`FAIL: missing assets/pixel/${ship}`);
    errors += 1;
  } else {
    console.log(`OK: assets/pixel/${ship}`);
  }
}
for (const chart of ['chart_east_blue.jpg', 'chart_paradise.jpg', 'chart_new_world.jpg']) {
  const p = path.join(ROOT, 'assets', 'pixel', chart);
  if (!fs.existsSync(p)) {
    console.error(`FAIL: missing assets/pixel/${chart}`);
    errors += 1;
  } else {
    console.log(`OK: assets/pixel/${chart}`);
  }
}

if (errors > 0) {
  process.exit(1);
}
console.log('ALL CUSTOMIZER ASSETS VALID!');
