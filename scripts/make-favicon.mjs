#!/usr/bin/env node
/**
 * `public/images/logo.png` (512×512, palitrali PNG) dan haqiqiy favicon
 * fayllari yasaladi:
 *
 *   public/favicon.ico            — 16/24/32/48 (ichida PNG, zamonaviy format)
 *   public/images/icons/icon-*.png — 32/48/180/192/512 (manifest va apple-touch)
 *
 * Nima uchun: `/favicon.ico` so'rovi hozircha ilova HTML'ini qaytaradi
 * (SPA fallback). Google `<link rel="icon">`ni o'qiy oladi, Yandex esa
 * an'anaviy ravishda `/favicon.ico`ni birinchi oladi — shu sabab qidiruv
 * natijasidagi rasm global sharcha bo'lib qoladi.
 *
 * Kutubxona ishlatilmaydi: PNG kodini ochish va qayta yozish shu faylning
 * o'zida (zlib + CRC32), chunki loyihada rasm qayta ishlovchi bog'liqlik yo'q.
 *
 * Ishlatish: npm run favicon
 */
import { deflateSync, inflateSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'public', 'images', 'logo.png');
const ICO_OUT = join(ROOT, 'public', 'favicon.ico');
const ICON_DIR = join(ROOT, 'public', 'images', 'icons');

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** Palitrali (color type 3) yoki to'g'ridan-to'g'ri RGBA PNG'dan RGBA piksellar. */
function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('PNG emas');
  let width = 0;
  let height = 0;
  let depth = 0;
  let color = 0;
  let interlace = 0;
  let palette = null;
  let trns = null;
  const idat = [];
  for (let off = 8; off + 8 <= buf.length; ) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      depth = data[8];
      color = data[9];
      interlace = data[12];
    } else if (type === 'PLTE') palette = data;
    else if (type === 'tRNS') trns = data;
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (interlace !== 0) throw new Error("interlaced PNG qo'llab-quvvatlanmaydi");
  if (depth !== 8) throw new Error(`faqat 8 bit chuqurlik kerak, topildi ${depth}`);
  const channels = color === 3 ? 1 : color === 6 ? 4 : color === 2 ? 3 : 0;
  if (!channels) throw new Error(`rang turi ${channels} qo'llab-quvvatlanmaydi`);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(width * height * channels);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, y * (stride + 1) + 1 + stride);
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? out[y * stride + x - channels] : 0;
      const up = y > 0 ? out[(y - 1) * stride + x] : 0;
      const upLeft = y > 0 && x >= channels ? out[(y - 1) * stride + x - channels] : 0;
      const v = line[x];
      out[y * stride + x] =
        filter === 0 ? v : filter === 1 ? (v + left) & 0xff : filter === 2 ? (v + up) & 0xff : filter === 3 ? (v + ((left + up) >> 1)) & 0xff : (v + paeth(left, up, upLeft)) & 0xff;
    }
  }
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    if (color === 3) {
      const idx = out[i];
      rgba[i * 4] = palette[idx * 3];
      rgba[i * 4 + 1] = palette[idx * 3 + 1];
      rgba[i * 4 + 2] = palette[idx * 3 + 2];
      rgba[i * 4 + 3] = trns ? (trns[idx] ?? 0) : 255;
    } else if (color === 6) {
      rgba.set(out.subarray(i * 4, i * 4 + 4), i * 4);
    } else {
      rgba[i * 4] = out[i * 3];
      rgba[i * 4 + 1] = out[i * 3 + 1];
      rgba[i * 4 + 2] = out[i * 3 + 2];
      rgba[i * 4 + 3] = 255;
    }
  }
  return { width, height, rgba };
}

/**
 * Maydon o'rtacha (area-average) qisqartirish. Alpha — faqat ko'rinadigan
 * piksellar bo'yicha o'rtacha: aks holda shaffof chekka rangni «yuydi».
 */
function resize(src, w, h, tw, th) {
  const out = new Uint8Array(tw * th * 4);
  const sx = w / tw;
  const sy = h / th;
  for (let ty = 0; ty < th; ty++) {
    const y0 = Math.floor(ty * sy);
    const y1 = Math.min(h, Math.max(y0 + 1, Math.ceil((ty + 1) * sy)));
    for (let tx = 0; tx < tw; tx++) {
      const x0 = Math.floor(tx * sx);
      const x1 = Math.min(w, Math.max(x0 + 1, Math.ceil((tx + 1) * sx)));
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let cov = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * w + x) * 4;
          const al = src[i + 3];
          r += src[i] * al;
          g += src[i + 1] * al;
          b += src[i + 2] * al;
          a += al;
          cov++;
        }
      }
      const o = (ty * tw + tx) * 4;
      if (a === 0) {
        out[o + 3] = 0;
        continue;
      }
      // premultiplied emas: ranglarni alpha bo'yicha og'irlikli o'rtacha
      out[o] = Math.round(r / a);
      out[o + 1] = Math.round(g / a);
      out[o + 2] = Math.round(b / a);
      out[o + 3] = Math.round(a / cov);
    }
  }
  return out;
}

function encodePng(w, h, rgba) {
  const stride = w * 4;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0; // filter: None
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** ICO ichida PNG saqlash mumkin (Vista+); kenglik/balandlik 0 = 256. */
function buildIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const dirs = Buffer.alloc(16 * images.length);
  const parts = [header, dirs];
  images.forEach((png, i) => {
    const size = png.size >= 256 ? 0 : png.size;
    dirs[i * 16] = size;
    dirs[i * 16 + 1] = size;
    dirs[i * 16 + 2] = 0;
    dirs[i * 16 + 3] = 0;
    dirs.writeUInt16LE(1, i * 16 + 4);
    dirs.writeUInt16LE(32, i * 16 + 6);
    dirs.writeUInt32LE(png.buf.length, i * 16 + 8);
    dirs.writeUInt32LE(offset, i * 16 + 12);
    offset += png.buf.length;
    parts.push(png.buf);
  });
  return Buffer.concat(parts);
}

const src = decodePng(readFileSync(SRC));
console.log(`logo.png: ${src.width}×${src.height}, ${(readFileSync(SRC).length / 1024).toFixed(1)} kB`);

const icoSizes = [16, 24, 32, 48];
const ico = buildIco(
  icoSizes.map(size => ({
    size,
    buf: encodePng(size, size, resize(src.rgba, src.width, src.height, size, size)),
  }))
);
writeFileSync(ICO_OUT, ico);
console.log(`favicon.ico: ${(ico.length / 1024).toFixed(1)} kB (${icoSizes.join('/')} px)`);

for (const size of [32, 48, 180, 192]) {
  const png = encodePng(size, size, resize(src.rgba, src.width, src.height, size, size));
  writeFileSync(join(ICON_DIR, `icon-${size}.png`), png);
  console.log(`icons/icon-${size}.png: ${(png.length / 1024).toFixed(1)} kB`);
}
writeFileSync(join(ICON_DIR, 'icon-512.png'), readFileSync(SRC));
console.log('icons/icon-512.png: nusxa (asl 512×512)');
