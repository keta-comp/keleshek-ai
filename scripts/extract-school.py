#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Maktab ro'yxatidan (9-maktab, 55-maktab — Kegeyli) FAQAT sinf, familiya va
ismni oladi.

    python scripts/extract-school.py [fayl.xlsx] [chiqish.json]

MILLATI, ТЎҒИЛГАН ЙИЛИ/ОЙИ/КУНИ, ЖШШИР ва паспорт серияси/рақами —
o'qilmaydi, hech qaysi faylga yozilmaydi (platforma uchun kerak emas va
bolalarning shaxsiy ma'lumoti). Отасининг исми (shart emas) ham olinmaydi.

Ma'lumot boshlanadigan qator fayldan faylga farq qiladi, shuning uchun
«сифллар» ustunida raqam ko'ringan birinchi qatordan boshlab o'qiladi.
"""
import glob
import json
import re
import sys

from openpyxl import load_workbook

SRC = sys.argv[1] if len(sys.argv) > 1 else (glob.glob(r"C:/Users/KETA-COMP/Desktop/9*xlsx") or [None])[0]
OUT = sys.argv[2] if len(sys.argv) > 2 else r"C:/Users/KETA-COMP/Desktop/keleshekai-main/local-stack/tmp-9maktab.json"
if not SRC:
    raise SystemExit("Ro'yxat fayli topilmadi")

ws = load_workbook(SRC, read_only=True, data_only=True).worksheets[0]
rows = list(ws.iter_rows(values_only=True))

# Ustunlar: 0=№ 1=tuman 2=maktab 3=sinf 4=ФИШ 5=миллати 6=tug'ilgan sana 7=ЖШШИР 8-9=passport
KEEP = (2, 3, 4)
seen = set()
data = []
bad = []
for r in rows:
    cells = [r[i] if i < len(r) else None for i in KEEP]
    klass = str(cells[1] or "").strip()
    fish = " ".join(str(cells[2] or "").split())
    if not klass or not fish:
        continue
    m = re.match(r"(\d+)", klass)
    if not m:
        # Maktab ustuni to'ldirilgan, lekin sinf raqami yo'q — bu ma'lumot
        # qatori, uni yashirmaymiz.
        if re.search(r"\d+\s*[-\s]?(макт|мактаб|maktab)", str(cells[0] or ""), re.I):
            bad.append(("sinf o'qilmadi", klass, fish))
        continue  # sarlavha/qo'shimcha qator
    grade = int(m.group(1))
    if not 1 <= grade <= 11:
        bad.append(("sinf raqami", klass, fish))
        continue
    toks = fish.split()
    if len(toks) < 2:
        bad.append(("ism to'liq yozilmagan", klass, fish))
        continue
    key = (grade, toks[0].lower(), toks[1].lower())
    if key in seen:
        bad.append(("fayl ichida takror", klass, fish))
        continue
    seen.add(key)
    data.append({
        "maktab": str(cells[0] or "").strip(),
        "klass": klass,
        "grade": grade,
        "surname": toks[0].capitalize(),
        "given": toks[1].capitalize(),
        "raw": fish,
    })

with open(OUT, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=1)

by = {}
for d in data:
    by[d["grade"]] = by.get(d["grade"], 0) + 1
print("Jami qator:", len(data))
print("Sinflar:", " ".join(f"{k}:{by[k]}" for k in sorted(by)))
print("5-11 sinf:", sum(v for k, v in by.items() if k >= 5))
print("O'tkazib yuborilgan:", len(bad))
for b in bad[:12]:
    print("  ", b)
print("Yozildi:", OUT)
