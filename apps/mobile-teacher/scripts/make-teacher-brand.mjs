/**
 * Ustoz ikonkasi — talaba brendining bir qadam o'zgargan nusxasi: fon oqdan
 * yengil binafshaga suriladi, belgidagi to'rt burchakli yulduz akademiya
 * shapchasiga (oltin rangda, binafsha püshkek bilan) almashtiriladi. Kalka,
 * kitob, masshtab va markaz judi — ikkala APK bir oilaga tegishli, lekin
 * stolda ajralib turadi.
 *
 *     node scripts/make-teacher-brand.mjs     # apps/mobile-teacher ichida
 *
 * Manba — `apps/mobile/assets/brand`dagi JONLI fayllar, logo.png emas:
 * 19275a2'da talaba ikonkasi qo'lda «oq fon + binafsha belgi» ko'rinishiga
 * o'tkazilgan, eski generator esa «binafsha gradient + oq belgi»da qolgan edi.
 * Shu sabab ustoz nusxasi jonli piksellardan ko'chiriladi va belgi masshtabi
 * har bir faylning o'z kontent qutisidan hisoblanadi — talaba ikonkasi
 * keyinchalik o'lchamini o'zgartirsa ham shapcha joyidan adashmaydi.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const repo = path.resolve(import.meta.dirname, '../../..');
const src = path.join(repo, 'apps', 'mobile', 'assets', 'brand');
const dst = path.join(repo, 'apps', 'mobile-teacher', 'assets', 'brand');
const logo = PNG.sync.read(readFileSync(path.join(repo, 'public', 'images', 'logo.png')));

const BG_TINT = [233, 226, 255]; // violet50 (f3efff) bilan violet200 (d5c9ff) orasi
// Shapcha — butun belgidagi yagona issiq tus: 48 dp da ham «boshqa ilova» deydi.
const CAP = [240, 180, 41]; // colors.gold
const TASSEL = [44, 26, 107]; // colors.violet900 — püshkek arqanı hám tugması
const MARK_FILES = ['app-icon.png', 'icon-foreground.png', 'icon-monochrome.png', 'splash-mark.png'];

/* ------------------------------------------------------------------ belgi tahlili */

/** alpha>8 bo'lgan piksellarni 4-qo'shni bog'liq bloklarga ajratadi. */
function blobs(img, minArea = 400) {
  const { width: w, height: h } = img;
  const seen = new Uint8Array(w * h);
  const out = [];
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const start = y * w + x;
      if (seen[start] || img.data[start * 4 + 3] <= 8) {
        seen[start] = 1;
        continue;
      }
      const mask = new Uint8Array(w * h);
      const stack = [start];
      seen[start] = 1;
      mask[start] = 1;
      let area = 0;
      let x0 = w;
      let y0 = h;
      let x1 = -1;
      let y1 = -1;
      while (stack.length) {
        const p = stack.pop();
        const px = p % w;
        const py = (p - px) / w;
        area += 1;
        x0 = Math.min(x0, px);
        x1 = Math.max(x1, px);
        y0 = Math.min(y0, py);
        y1 = Math.max(y1, py);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = px + dx;
          const ny = py + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (seen[q] || img.data[q * 4 + 3] <= 8) continue;
          seen[q] = 1;
          mask[q] = 1;
          stack.push(q);
        }
      }
      if (area >= minArea) out.push({ mask, area, x0, y0, x1, y1 });
    }
  }
  return out;
}

const parts = blobs(logo);
// Yulduz — kalkaga tegmagan, yuqori-o'ngdagi kichik blok (kitob pastda, kalka chapda).
const star = parts.find(p => p.x0 > 300 && p.y1 < 200 && p.area < 20000);
if (!star) throw new Error("logo.png'dan yulduz bo'lagi topilmadi — brend belgisi o'zgarganmi?");
const LOGO = parts.reduce(
  (b, p) => ({ x0: Math.min(b.x0, p.x0), y0: Math.min(b.y0, p.y0), x1: Math.max(b.x1, p.x1), y1: Math.max(b.y1, p.y1) }),
  { x0: 1e9, y0: 1e9, x1: -1, y1: -1 },
);

/* ------------------------------------------------------------------ piksel yordamchilari */

function transparent(w, h) {
  const img = new PNG({ width: w, height: h });
  img.data.fill(0);
  return img;
}

function isOpaque(img) {
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i] !== 255) return false;
  return true;
}

const isWhite = (d, i) => d[i] > 246 && d[i + 1] > 246 && d[i + 2] > 246;

/** Fayldagi belgi qutisi: shaffof fayllarda alpha>8, to'q fayllarda oqdan farq. */
function contentBox(img) {
  const opaque = isOpaque(img);
  let x0 = img.width;
  let y0 = img.height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < img.height; y += 1) {
    for (let x = 0; x < img.width; x += 1) {
      const i = (y * img.width + x) * 4;
      const hit = opaque ? !isWhite(img.data, i) : img.data[i + 3] > 8;
      if (!hit) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  if (x1 < 0) throw new Error('belgi qutisi bo\'sh — fayl kutilmagan ko\'rinishda');
  return { x0, y0, x1, y1, opaque };
}

/** logo.png koordinatalarini fayl koordinatalariga o'tkazish (masshtab + siljish). */
function mapping(img) {
  const b = contentBox(img);
  const s = (b.x1 - b.x0 + 1) / (LOGO.x1 - LOGO.x0 + 1);
  return { s, ox: b.x0 - LOGO.x0 * s, oy: b.y0 - LOGO.y0 * s, opaque: b.opaque };
}

function fillPolygon(img, pts, color) {
  const ys = pts.map(p => p[1]);
  const from = Math.max(0, Math.floor(Math.min(...ys)));
  const to = Math.min(img.height - 1, Math.ceil(Math.max(...ys)));
  for (let y = from; y <= to; y += 1) {
    const hits = [];
    for (let i = 0; i < pts.length; i += 1) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % pts.length];
      if (y1 === y2) continue;
      if (y >= Math.min(y1, y2) && y <= Math.max(y1, y2)) hits.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
    }
    hits.sort((a, c) => a - c);
    for (let k = 0; k + 1 < hits.length; k += 2) {
      for (let x = Math.round(hits[k]); x <= Math.round(hits[k + 1]); x += 1) {
        if (x < 0 || x >= img.width) continue;
        const i = (y * img.width + x) * 4;
        img.data[i] = color[0];
        img.data[i + 1] = color[1];
        img.data[i + 2] = color[2];
        img.data[i + 3] = 255;
      }
    }
  }
}

function fillDisc(img, cx, cy, rad, color) {
  for (let y = Math.floor(cy - rad); y <= Math.ceil(cy + rad); y += 1) {
    for (let x = Math.floor(cx - rad); x <= Math.ceil(cx + rad); x += 1) {
      if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > rad) continue;
      const i = (y * img.width + x) * 4;
      img.data[i] = color[0];
      img.data[i + 1] = color[1];
      img.data[i + 2] = color[2];
      img.data[i + 3] = 255;
    }
  }
}

/**
 * Akademiyalıq shápxe (logo.png 512×512 koordinatalarida): romboz taxta,
 * uning qalinligi, trapesiya doqqı, tugma va püshkek. Yulduz bo'lgan
 * yuqori-o'ng bo'shliqni egallaydi; chap uchi x=342 — kalkaning o'ng chekkasi
 * (y 10–140 da x≤338) bilan urishmaydi.
 */
function capShapes(color, tassel) {
  const cx = 416;
  return [
    { kind: 'poly', pts: [[cx - 74, 66], [cx, 36], [cx + 74, 66], [cx, 96]], color },
    { kind: 'poly', pts: [[cx - 74, 66], [cx, 96], [cx + 74, 66], [cx + 74, 72], [cx, 102], [cx - 74, 72]], color },
    { kind: 'poly', pts: [[cx - 32, 80], [cx + 32, 80], [cx + 27, 110], [cx - 27, 110]], color },
    { kind: 'disc', cx, cy: 33, r: 6, color },
    { kind: 'poly', pts: [[cx + 66, 70], [cx + 73, 70], [cx + 73, 104], [cx + 66, 104]], color: tassel },
    { kind: 'disc', cx: cx + 69, cy: 109, r: 8, color: tassel },
  ];
}

/** Shapchani 2× supersample bilan chizib, qirralarini silliqlaydi. */
function capOverlay(img, map, color, tassel) {
  const SS = 2;
  const big = transparent(img.width * SS, img.height * SS);
  const X = x => (map.ox + x * map.s) * SS;
  const Y = y => (map.oy + y * map.s) * SS;
  for (const shape of capShapes(color, tassel)) {
    if (shape.kind === 'poly') {
      fillPolygon(big, shape.pts.map(([x, y]) => [X(x), Y(y)]), shape.color);
    } else {
      fillDisc(big, X(shape.cx), Y(shape.cy), shape.r * map.s * SS, shape.color);
    }
  }
  const out = transparent(img.width, img.height);
  for (let y = 0; y < img.height; y += 1) {
    for (let x = 0; x < img.width; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let dy = 0; dy < SS; dy += 1) {
        for (let dx = 0; dx < SS; dx += 1) {
          const i = ((y * SS + dy) * big.width + x * SS + dx) * 4;
          const al = big.data[i + 3];
          a += al;
          r += big.data[i] * al;
          g += big.data[i + 1] * al;
          b += big.data[i + 2] * al;
        }
      }
      const o = (y * img.width + x) * 4;
      if (!a) continue;
      out.data[o] = Math.round(r / a);
      out.data[o + 1] = Math.round(g / a);
      out.data[o + 2] = Math.round(b / a);
      out.data[o + 3] = Math.round(a / (SS * SS));
    }
  }
  return out;
}

function sourceOver(base, top) {
  for (let i = 0; i < base.data.length; i += 4) {
    const a = top.data[i + 3] / 255;
    if (!a) continue;
    for (let c = 0; c < 3; c += 1) base.data[i + c] = Math.round(top.data[i + c] * a + base.data[i + c] * (1 - a));
    base.data[i + 3] = Math.max(base.data[i + 3], top.data[i + 3]);
  }
  return base;
}

/* ------------------------------------------------------------------ yasash */

/** Yulduzni o'chiradi: logo to'ridagi namuna yulduz maskasiga (yoki qo'shnisiga) tushsa. */
function eraseStar(img, map) {
  const { width: w, height: h } = img;
  const lw = logo.width;
  const clear = base => {
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const lx = (x - map.ox) / map.s;
        const ly = (y - map.oy) / map.s;
        if (lx < 0 || ly < 0 || lx >= lw || ly >= logo.height) continue;
        const hit = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const nx = Math.round(lx) + dx;
          const ny = Math.round(ly) + dy;
          return nx >= 0 && ny >= 0 && nx < lw && ny < logo.height && star.mask[ny * lw + nx] === 1;
        });
        if (!hit) continue;
        const i = (y * w + x) * 4;
        if (map.opaque) {
          img.data[i] = base[0];
          img.data[i + 1] = base[1];
          img.data[i + 2] = base[2];
          img.data[i + 3] = 255;
        } else {
          img.data[i + 3] = 0;
        }
      }
    }
  };
  clear(BG_TINT);
}

function tintBackground(img) {
  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i + 3] === 0) continue;
    if (!isWhite(img.data, i)) continue;
    img.data[i] = BG_TINT[0];
    img.data[i + 1] = BG_TINT[1];
    img.data[i + 2] = BG_TINT[2];
  }
  return img;
}

/** Monochrome qatlam bir tusli bo'lib qolishi kerak — fayldagi asosiy tus olinadi. */
function dominantColor(img) {
  const counts = new Map();
  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i + 3] <= 8 || isWhite(img.data, i)) continue;
    const key = (img.data[i] << 16) | (img.data[i + 1] << 8) | img.data[i + 2];
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (!best) throw new Error('monochrome qatlamda asosiy tus topilmadi');
  return [(best[0] >> 16) & 255, (best[0] >> 8) & 255, best[0] & 255];
}

for (const name of MARK_FILES) {
  const img = PNG.sync.read(readFileSync(path.join(src, name)));
  const map = mapping(img);
  if (map.opaque) tintBackground(img);
  eraseStar(img, map);
  const mono = name === 'icon-monochrome.png';
  const color = mono ? dominantColor(img) : CAP;
  sourceOver(img, capOverlay(img, map, color, mono ? color : TASSEL));
  writeFileSync(path.join(dst, name), PNG.sync.write(img, { palette: false }));
  console.log(name, 'markaziy masshtab', map.s.toFixed(3), mono ? `(monochrome ${color.join(',')})` : '');
}

// Fon qatlami — tekis tus; talaba faylida butunlay oq edi.
const bg = PNG.sync.read(readFileSync(path.join(src, 'icon-background.png')));
tintBackground(bg);
writeFileSync(path.join(dst, 'icon-background.png'), PNG.sync.write(bg, { palette: false }));

console.log('ustoz brendi:', dst);
