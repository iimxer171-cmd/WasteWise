"""
Reviewing downloaded web photos before they are used for training.

    .venv\\Scripts\\python tools\\review_web.py sheets               numbered contact sheets per material
    .venv\\Scripts\\python tools\\review_web.py accept metal 3,7,12  move all metal photos EXCEPT 3, 7 and 12 into dataset/web/
                                                                    (or: accept metal all)
    .venv\\Scripts\\python tools\\review_web.py relabel plastic 31,32 glass   move photos showing another material
                                                                    (do relabels before accepting: indexes are per folder)

Rejected photos (logos, adverts, wrong material, people...) stay in dataset/web-staging. Accepted photos go to
dataset/web/<material>/ and their author/licence rows to dataset/web/SOURCES.csv.
"""
from __future__ import annotations

import csv
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ML_DIR = Path(__file__).resolve().parent.parent
STAGING = ML_DIR / "dataset" / "web-staging"
WEB = ML_DIR / "dataset" / "web"
SHEETS = STAGING / "_sheets"
THUMB, COLS, PER_SHEET = 150, 8, 48


def photos(material: str) -> list[Path]:
    return sorted((STAGING / material).glob("*.jpg"))


def sheets():
    SHEETS.mkdir(parents=True, exist_ok=True)
    for material in sorted(p.name for p in STAGING.iterdir() if p.is_dir() and not p.name.startswith("_")):
        files = photos(material)
        for start in range(0, len(files), PER_SHEET):
            chunk = files[start:start + PER_SHEET]
            rows = (len(chunk) + COLS - 1) // COLS
            sheet = Image.new("RGB", (COLS * THUMB, rows * (THUMB + 18)), "white")
            draw = ImageDraw.Draw(sheet)
            for i, f in enumerate(chunk):
                with Image.open(f) as im:
                    im.thumbnail((THUMB - 6, THUMB - 6))
                    x, y = (i % COLS) * THUMB, (i // COLS) * (THUMB + 18)
                    sheet.paste(im, (x + (THUMB - im.width) // 2, y + 18 + (THUMB - im.height) // 2 - 3))
                    draw.rectangle([x, y, x + THUMB - 1, y + 16], fill="black")
                    draw.text((x + 4, y + 3), f"{start + i}", fill="yellow")
            out = SHEETS / f"{material}_{start // PER_SHEET + 1}.png"
            sheet.save(out)
            print(out)


def accept(material: str, rejected: str):
    files = photos(material)
    drop = set() if rejected == "all" else {int(x) for x in rejected.split(",") if x.strip()}
    rows = {}
    with open(STAGING / "sources.csv", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            rows[row["file"]] = row
    (WEB / material).mkdir(parents=True, exist_ok=True)
    out_csv = WEB / "SOURCES.csv"
    new = not out_csv.exists()
    moved = 0
    with open(out_csv, "a", newline="", encoding="utf-8") as out:
        w = csv.DictWriter(out, fieldnames=["file", "material", "query", "title", "page", "license", "artist"])
        if new:
            w.writeheader()
        for i, f in enumerate(files):
            if i in drop:
                continue
            row = rows.get(f"{material}/{f.name}", {"file": f"{material}/{f.name}", "material": material})
            shutil.move(str(f), WEB / material / f.name)
            w.writerow(row)
            moved += 1
    print(f"{material}: {moved} accepted, {len(drop)} rejected")


def relabel(source: str, indexes: str, target: str):
    """Moves photos that show a different material (e.g. a glass Sprite bottle found by a 'plastic' search)."""
    files = photos(source)
    picked = [files[int(x)] for x in indexes.split(",") if x.strip()]
    rows = list(csv.DictReader(open(STAGING / "sources.csv", encoding="utf-8")))
    (STAGING / target).mkdir(exist_ok=True)
    for f in picked:
        shutil.move(str(f), STAGING / target / f.name)
        for row in rows:
            if row["file"] == f"{source}/{f.name}":
                row["file"], row["material"] = f"{target}/{f.name}", target
    with open(STAGING / "sources.csv", "w", newline="", encoding="utf-8") as out:
        w = csv.DictWriter(out, fieldnames=["file", "material", "query", "title", "page", "license", "artist"])
        w.writeheader()
        w.writerows(rows)
    print(f"moved {len(picked)} photos from {source} to {target}")


if __name__ == "__main__":
    if sys.argv[1:2] == ["sheets"]:
        sheets()
    elif sys.argv[1:2] == ["accept"] and len(sys.argv) == 4:
        accept(sys.argv[2], sys.argv[3])
    elif sys.argv[1:2] == ["relabel"] and len(sys.argv) == 5:
        relabel(sys.argv[2], sys.argv[3], sys.argv[4])
    else:
        print(__doc__)
