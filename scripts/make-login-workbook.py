#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Guruh/maktab importi loginlarini Excel daftariga aylantiradi.

    python scripts/make-login-workbook.py [loginler.csv] [chiqish.xlsx]
    python scripts/make-login-workbook.py --school        # 9-maktab daftaridan
    python scripts/make-login-workbook.py --school --maktab 55-maktab

Varqa 1 «Loginlar» — import qilingan o'quvchilar: Ism, Familiya, Ota nomi,
To'liq F.I.Sh., Guruh, Email, Parol. Varqa 2 «Avval ro'yxatdan o'tganlar» —
platformaga o'zi kirgan akkauntrlar (parollari bizda yo'q); `--school` va
`--no-sheet2` rejimida bu varqa yozilmaydi.

Manbalar repo tashqarisida: import-cohort.mjs CSV ni `Dizim`ga yozadi,
2-varqa uchun JSON esa local-stack/tmp-eski-faol.json (PROD'dan: telefon, maktab,
sinf, kasb-test soni, kirish usuli, telegram) va tmp-merge-map.json (ro'yxat
bilan mosliklar) dan olinadi; takrorlar tmp-dups-final.json bo'yicha chiqadi.
"""
import csv, json, re, sys
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from openpyxl.utils import get_column_letter

SCHOOL = "--school" in sys.argv
A = sys.argv[1:]
MAKTAB = A[A.index("--maktab") + 1] if "--maktab" in A else "9-maktab"
_pos = [a for i, a in enumerate(A) if not a.startswith("--") and A[i - 1] != "--maktab"]
# CSV nomi maktab nomini saqlaydi (`55-maktab-loginler.csv`), xlsx nomi qisqa.
CSVSLUG = re.sub(r"\s+", "-", MAKTAB.strip().lower())
SLUG = re.sub(r"[^0-9a-z]+", "", MAKTAB.lower()) or "maktab"
CSV = (_pos[0] if _pos else
       f"C:/Users/KETA-COMP/Desktop/Dizim/{CSVSLUG}-loginler.csv" if SCHOOL else
       r"C:/Users/KETA-COMP/Desktop/Dizim/loginler.csv")
OUT = (_pos[1] if len(_pos) > 1 else
       f"C:/Users/KETA-COMP/Desktop/KELESHEK_{SLUG}_loginlar.xlsx" if SCHOOL else
       r"C:/Users/KETA-COMP/Desktop/KELESHEK_oquvchilar_loginlar.xlsx")
SHEET2 = "--no-sheet2" not in sys.argv and not SCHOOL

VIOLET = "6D28D9"
LIGHT = "F5F3FF"
GRAY = "6B7280"

def bolak(name):
    """«JalimbetovAzizbekMaman ulı» → familiya, ism, qolgan qismlar."""
    parts = []
    for tok in name.split():
        parts.extend(re.split(r'(?<=[a-z])(?=[A-Z])', tok))
    return [p for p in parts if p]

def style(ws, widths, rows):
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    head = ws[1]
    for c in head:
        c.font = Font(bold=True, color="FFFFFF", size=11)
        c.fill = PatternFill("solid", fgColor=VIOLET)
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[1].height = 26
    thin = Side(style="thin", color="E5E7EB")
    for r in range(2, rows + 2):
        for c in range(1, len(widths) + 1):
            cell = ws.cell(row=r, column=c)
            cell.border = Border(bottom=thin)
            cell.alignment = Alignment(vertical="center")
            if r % 2 == 0:
                cell.fill = PatternFill("solid", fgColor=LIGHT)
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(widths))}{rows + 1}"

wb = Workbook()

# Biriktirish xaritasi: ro'yxat ma'lumoti avval o'zi ochilgan akkauntga
# qo'shilgan, importdan yaratilgan pochta esa bazadan o'chirilgan.
MOSE = r"C:/Users/KETA-COMP/Desktop/keleshekai-main/local-stack/tmp-merge-map.json"
try:
    with open(MOSE, encoding="utf-8") as f:
        _pairs = json.load(f)
except FileNotFoundError:
    _pairs = []
mose_by_eski = {p["eskiEmail"].lower(): p for p in _pairs}
mose_yangi = {p["yangiEmail"].lower(): p for p in _pairs}

# ------------------------------- 1-varqa ---------------------------------
ws = wb.active
ws.title = "Loginlar"
hdr = (["#", "Ism", "Familiya", "To'liq F.I.Sh.", "Sinf", "Klass", "Maktab", "Email (login)", "Parol"]
       if SCHOOL else
       ["#", "Ism", "Familiya", "Ota nomi", "To'liq F.I.Sh.", "Guruh", "Guruh nomi", "Email (login)", "Parol"])
ws.append(hdr)

with open(CSV, encoding="utf-8-sig", newline="") as f:
    data = list(csv.DictReader(f))
if not SCHOOL:
    data = [r for r in data if r["pochta"].lower() not in mose_yangi]

n = 0
for row in data:
    parts = bolak(row["F.I.Sh."].strip())
    familiya = parts[0] if parts else ""
    ism = parts[1] if len(parts) > 1 else ""
    ota = " ".join(parts[2:]) if len(parts) > 2 else ""
    n += 1
    if SCHOOL:
        klass = row["guruh nomi"].split(",")[-1].strip()
        ws.append([n, ism, familiya, row["F.I.Sh."].strip(), f'{row["guruh"]}-sinf', klass,
                   MAKTAB, row["pochta"], row["parol"]])
    else:
        ws.append([n, ism, familiya, ota, row["F.I.Sh."].strip(), row["guruh"],
                   row["guruh nomi"], row["pochta"], row["parol"]])

style(ws, [5, 16, 20, 40, 9, 9, 11, 34, 15] if SCHOOL else [5, 16, 20, 26, 42, 8, 34, 34, 15], n)
for r in range(2, n + 2):
    ws.cell(row=r, column=9).font = Font(name="Consolas", bold=True, size=11)
    ws.cell(row=r, column=9).alignment = Alignment(horizontal="center")
    ws.cell(row=r, column=8).font = Font(name="Consolas", size=10)
    ws.cell(row=r, column=5 if SCHOOL else 6).alignment = Alignment(horizontal="center")

# guruhlar bo'yicha yakuniy qator
if SCHOOL:
    sinflar = ", ".join(f'{s}-sinf' for s in sorted({int(r["guruh"]) for r in data}))
    PARTIYA = "maktab%s-2026-12" % re.sub(r"\D", "", MAKTAB)
    last = ws.cell(row=n + 3, column=1, value=f"Jami: {n} o'quvchi, sinflar: {sinflar}. "
                f"Maktab: {MAKTAB} (Kegeyli) · Partiya: {PARTIYA} · Admin panelida import belgisi bilan ko'rinadi. "
                "Kasbiy test natijalari yozilmagan — o'quvchi sinfda o'zi topshiradi.")
else:
    last = ws.cell(row=n + 3, column=1, value=f"Jami: {n} o'quvchi, {len({r['guruh'] for r in data})} guruh. "
                f"Partiya: guruh-2026-12 · Admin panelida «guruh importi» belgisi va guruh kodi ko'rinadi. "
                f"{len(mose_yangi)} nafari avval o'zi ochilgan akkauntiga birlashtirildi — ular bu varaqda YO'Q, "
                "2-varqadagi eski pochta orqali kiradi.")
last.font = Font(italic=True, color=GRAY)

if not SHEET2:
    wb.save(OUT)
    print(f"Yozildi: {OUT}")
    print(f"Loginlar varag'i: {n} qator")
    sys.exit(0)

# ------------------------------- 2-varqa ---------------------------------
ws2 = wb.create_sheet("Avval ro'yxatdan o'tganlar")
ws2.append(["Kun", "Rol", "F.I.Sh.", "Email (login)", "Parol", "Telefon", "Maktab (o'zi yozgan)",
            "Sinf", "Kasb-test", "Kirish usuli", "Telegram", "Ro'yxatdagi mos qatori", "Izoh"])
FAOL = r"C:/Users/KETA-COMP/Desktop/keleshekai-main/local-stack/tmp-eski-faol.json"
with open(FAOL, encoding="utf-8") as f:
    b = json.load(f)
dups = set(e.lower() for e in json.load(open(r"C:/Users/KETA-COMP/Desktop/keleshekai-main/local-stack/tmp-dups-final.json", encoding="utf-8")))
b = [x for x in b if (x["email"] or "").lower() not in dups and (x["rol"] or "") in ("student", "parent", "teacher")]
ROK = {"student": "Talaba", "parent": "Ota-ona", "teacher": "O'qituvchi"}
m = 0
for x in b:
    e = (x["email"] or "").lower()
    p = mose_by_eski.get(e)
    if p:
        izoh = (f"RO'YXAT MA'LUMOTI SHU AKKAUNTGA QO'SHILDI: {p['royxatNom']} ({p['guruh']} guruh), "
                "ism va guruh kodi yangilandi. Guruh importida yaratilgan "
                f"{p['yangiEmail']} akkaunti o'chirildi — parolingiz o'zgarmadi.")
    elif x.get("yakun"):
        izoh = (f"Platformaga o'zi ro'yxatdan o'tgan, kasb testini {x['yakun']} marta yakunlagan. "
                "Ro'yxatda bunday nom topilmadi — parolini faqat egasi biladi.")
    else:
        izoh = "Platformaga o'zi ro'yxatdan o'tgan — paroli bizda yo'q. «Parolni unutdingizmi» orqali tiklanadi."
    m += 1
    ws2.append([x["ochilgan"], ROK.get(x["rol"], x["rol"]), x["f"], x["email"], "o'zi o'rnatgan",
                x["tel"], x["maktab"], x["sinf"], x["yakun"], x["prov"], x["tg_nick"],
                (f"{p['royxatNom']} · {p['guruh']}" if p else "—"), izoh])
style(ws2, [13, 11, 26, 32, 15, 15, 34, 8, 9, 12, 26, 34, 78], m)
ws2.column_dimensions["I"].width = 9
note = ws2.cell(row=m + 3, column=1,
                value=f"Jami: {m} ta akkaunt (15.12 gacha o'zi ro'yxatdan o'tganlar). Telefon, maktab va sinfni "
                      "ular o'zi kiritgan; «—» bo'sh degani. Ushbu ro'yxatda parollar yo'q — biz ularni o'zgartirmadik.")
note.font = Font(italic=True, color=GRAY)

wb.save(OUT)
print(f"Yozildi: {OUT}")
print(f"Loginlar varag'i: {n} qator; avval ro'yxatdan o'tganlar: {m} qator")
