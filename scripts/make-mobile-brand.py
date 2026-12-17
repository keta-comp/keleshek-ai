#!/usr/bin/env python3
"""Mobil brend assetlarini qayta yasaydi: oq fon + violet belgi.

Manba: apps/mobile/assets/brand/logo.png — shaffof fonda violet belgi,
lekin qirralarga tegib turadi (bbox 29,0,484,512). Shu sabab splash'da
logo katta va kesilgandek ko'rinadi. Bu skript belgini o'lchab, kerakli
chekinish bilan joylaydi va barcha fayllarni bir xil manbadan yasaydi.

Ishlatish: py scripts/make-mobile-brand.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
BRAND = ROOT / "apps" / "mobile" / "assets" / "brand"
SOURCE = BRAND / "logo.png"

# Brend violeti — apps/mobile/src/lib/theme.ts dagi tokenlar bilan bir xil.
TOP = (109, 79, 255)     # #6d4fff
BOTTOM = (44, 26, 107)   # #2c1a6b
MONO = (44, 26, 107)
WHITE = (255, 255, 255, 255)


def mark_mask(size: int, ratio: float) -> Image.Image:
    """Belgini `size` kanvadagi `ratio` qismga sig'dirib alpha niqob yasaydi."""
    src = Image.open(SOURCE).convert("RGBA")
    bbox = src.split()[3].getbbox()
    glyph = src.crop(bbox).split()[3]
    scale = (size * ratio) / max(glyph.size)
    glyph = glyph.resize(
        (max(1, round(glyph.width * scale)), max(1, round(glyph.height * scale))),
        Image.LANCZOS,
    )
    mask = Image.new("L", (size, size), 0)
    mask.paste(glyph, ((size - glyph.width) // 2, (size - glyph.height) // 2))
    return mask


def gradient_fill(size: int, top=TOP, bottom=BOTTOM) -> Image.Image:
    out = Image.new("RGBA", (size, size))
    draw = ImageDraw.Draw(out)
    for y in range(size):
        k = y / max(1, size - 1)
        draw.line(
            [(0, y), (size, y)],
            fill=(
                round(top[0] + (bottom[0] - top[0]) * k),
                round(top[1] + (bottom[1] - top[1]) * k),
                round(top[2] + (bottom[2] - top[2]) * k),
                255,
            ),
        )
    return out


def save(name: str, img: Image.Image) -> None:
    img.save(BRAND / name)
    print(f"{name:22} {img.size[0]}x{img.size[1]}  {img.mode}")


def main() -> None:
    # 1) Play Store / legacy ikonka: oq kvadrat, markazda violet belgi.
    icon = Image.new("RGBA", (1024, 1024), WHITE)
    icon.paste(gradient_fill(1024), (0, 0), mark_mask(1024, 0.58))
    save("app-icon.png", icon)

    # 2) Android adaptive icon — 432 px kanva, ko'rinadigan xavfsiz doira
    #    markazning ~61% qismi, shuning uchun belgi 0.50 ga kichraytiriladi.
    background = Image.new("RGBA", (432, 432), WHITE)
    save("icon-background.png", background)

    foreground = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
    foreground.paste(gradient_fill(432), (0, 0), mark_mask(432, 0.50))
    save("icon-foreground.png", foreground)

    mono = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
    mono.paste(Image.new("RGBA", (432, 432), MONO + (255,)), (0, 0), mark_mask(432, 0.50))
    save("icon-monochrome.png", mono)

    # 3) Splash: belgi kanvaning 58% i — qirralarga tegmaydi, to'liq ko'rinadi.
    splash = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    splash.paste(gradient_fill(512), (0, 0), mark_mask(512, 0.58))
    save("splash-mark.png", splash)


if __name__ == "__main__":
    main()
