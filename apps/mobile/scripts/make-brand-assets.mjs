/**
 * Brend rasmlaridan mobil ikonka/splash yasaydi: mavjud `public/images/logo.png`
 * belgisini oq rangga o'girib binafsha fon markaziga qo'yadi. Android adaptive
 * ikonkasida niqob chekkani kesadi, shuning uchun belgi mato (canvas)ning
 * 62 foizi sifatida joylanadi — bu Google Play talab qiladigan xavfsiz doira.
 */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const repo = path.resolve(import.meta.dirname, '../../..');
const out = path.join(import.meta.dirname, '../assets/brand');
mkdirSync(out, { recursive: true });

const logo = PNG.sync.read(readFileSync(path.join(repo, 'public/images/logo.png')));

function tinted(source, [r, g, b]) {
  const copy = new PNG({ width: source.width, height: source.height });
  for (let i = 0; i < source.data.length; i += 4) {
    copy.data[i] = r;
    copy.data[i + 1] = g;
    copy.data[i + 2] = b;
    copy.data[i + 3] = source.data[i + 3];
  }
  return copy;
}

function canvas(size, paint) {
  const img = new PNG({ width: size, height: size });
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const [r, g, b] = paint(x / size, y / size);
      const i = (y * size + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  return img;
}

function blend(base, mark, scale) {
  const side = Math.round(Math.min(mark.width, mark.height) * scale);
  const scaled = new PNG({ width: side, height: side });
  // oddiy ikki bosqichli suzish: avval yarim o'lcham, so'ng maqsad
  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      const sx = Math.min(mark.width - 1, Math.floor((x / side) * mark.width));
      const sy = Math.min(mark.height - 1, Math.floor((y / side) * mark.height));
      const src = (sy * mark.width + sx) * 4;
      const dst = (y * side + x) * 4;
      scaled.data[dst] = mark.data[src];
      scaled.data[dst + 1] = mark.data[src + 1];
      scaled.data[dst + 2] = mark.data[src + 2];
      scaled.data[dst + 3] = mark.data[src + 3];
    }
  }
  const left = Math.round((base.width - side) / 2);
  const top = Math.round((base.height - side) / 2);
  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      const s = (y * side + x) * 4;
      const a = scaled.data[s + 3] / 255;
      if (a === 0) continue;
      const d = ((top + y) * base.width + left + x) * 4;
      for (let c = 0; c < 3; c += 1) {
        base.data[d + c] = Math.round(scaled.data[s + c] * a + base.data[d + c] * (1 - a));
      }
      base.data[d + 3] = Math.max(base.data[d + 3], scaled.data[s + 3]);
    }
  }
  return base;
}

const violet = [124, 92, 255];
const deepTop = [75, 47, 214];
const deepBottom = [32, 18, 82];
const slope = (x, y) => [
  Math.round(deepTop[0] + (deepBottom[0] - deepTop[0]) * y),
  Math.round(deepTop[1] + (deepBottom[1] - deepTop[1]) * y),
  Math.round(deepTop[2] + (deepBottom[2] - deepTop[2]) * y),
];
const radial = (x, y) => {
  const d = Math.hypot(x - 0.5, y - 0.5) / 0.72;
  const t = Math.min(1, Math.max(0, d));
  return [
    Math.round(violet[0] * (1 - t) + deepBottom[0] * t),
    Math.round(violet[1] * (1 - t) + deepBottom[1] * t),
    Math.round(violet[2] * (1 - t) + deepBottom[2] * t),
  ];
};

function transparent(size) {
  const img = new PNG({ width: size, height: size });
  img.data.fill(0);
  return img;
}

const white = tinted(logo, [255, 255, 255]);
writeFileSync(path.join(out, 'app-icon.png'), PNG.sync.write(blend(canvas(1024, radial), white, 0.6)));
writeFileSync(path.join(out, 'icon-foreground.png'), PNG.sync.write(blend(transparent(432), white, 0.62)));
writeFileSync(path.join(out, 'icon-background.png'), PNG.sync.write(canvas(432, slope)));
writeFileSync(path.join(out, 'icon-monochrome.png'), PNG.sync.write(blend(transparent(432), white, 0.56)));
writeFileSync(path.join(out, 'splash-mark.png'), PNG.sync.write(blend(transparent(512), white, 0.72)));

copyFileSync(path.join(repo, 'public/images/logo.png'), path.join(out, 'logo.png'));
for (const pose of ['idle', 'greeting', 'thinking', 'speaking']) {
  copyFileSync(path.join(repo, `public/mentor/${pose}.png`), path.join(out, `mascot-${pose}.png`));
}
copyFileSync(path.join(repo, 'public/images/hero-students.webp'), path.join(out, 'hero-students.webp'));

console.log('brand assets:', out);
