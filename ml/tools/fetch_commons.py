"""
Downloads free-licensed photos of drink cans and bottles from Wikimedia Commons into a staging folder, with their
author and licence, for review before they are added to the training data (dataset/web/<material>/).

    .venv\\Scripts\\python tools\\fetch_commons.py            (needs internet; general brands)
    .venv\\Scripts\\python tools\\fetch_commons.py egypt      (drinks and cans popular in Egypt)

Each search term is tied to the material it shows. Search results also contain logos, adverts and buildings, so
every downloaded photo must be reviewed (tools/review_web.py) before training.
"""
from __future__ import annotations

import csv
import io
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

ML_DIR = Path(__file__).resolve().parent.parent
STAGING = ML_DIR / "dataset" / "web-staging"
UA = "WasteWiseStudentProject/1.0 (educational recycling classifier; offline use)"
PER_QUERY = 20

QUERIES = {
    "metal": [
        "Coca-Cola can", "Pepsi can", "Sprite can", "Fanta can", "7 Up can", "Mirinda can", "Schweppes can",
        "Red Bull can", "Monster Energy can", "energy drink can", "soft drink can", "aluminium beverage can",
        "crushed aluminium can", "empty soda can", "drink can litter", "tin can food", "canned food tin",
    ],
    "plastic": [
        "Coca-Cola plastic bottle", "Pepsi plastic bottle", "Sprite bottle", "Fanta bottle", "7 Up bottle",
        "Mirinda bottle", "PET bottle", "plastic water bottle", "mineral water bottle", "soft drink plastic bottle",
        "plastic bottle waste", "empty plastic bottle", "Nestle Pure Life bottle", "Aquafina bottle", "Dasani bottle",
        "energy drink plastic bottle", "Fury energy drink", "Baraka water", "plastic bottle Egypt",
    ],
    "glass": [
        "Coca-Cola glass bottle", "Pepsi glass bottle", "glass soda bottle", "Fanta glass bottle",
        "Schweppes glass bottle", "empty glass bottle", "beer bottle", "juice glass bottle", "glass bottle recycling",
        "green glass bottle", "brown glass bottle",
    ],
}


# Drinks, bottles and cans popular in Egypt (water, soft drinks, energy drinks, malt drinks, juices, food tins).
QUERIES_EGYPT = {
    "metal": [
        "Birell can", "Fayrouz can", "Rani juice can", "Rani Float", "Sting energy drink can", "Power Horse energy drink",
        "Schweppes Gold can", "Pepsi can Egypt", "Coca-Cola can Egypt", "fava beans can", "ful medames can", "tuna can",
        "canned beans", "Monster Energy drink", "Red Bull drink can",
    ],
    "plastic": [
        "Nestle Pure Life", "Baraka mineral water", "Hayat water", "Siwa water", "Safi water", "Aqua Delta water",
        "Big Cola", "Sting energy drink", "Fury energy drink", "Juhayna", "Beyti juice", "Pepsi 2 litre bottle",
        "Coca-Cola 1.5 litre bottle", "water bottles Egypt", "plastic bottles Cairo", "mineral water bottle 600 ml",
        "Egyptian mineral water", "plastic bottle Nile",
    ],
    "glass": [
        "Spiro Spathis", "Fayrouz bottle", "Birell bottle", "Schweppes bottle", "Coca-Cola bottle Egypt",
        "returnable Coca-Cola glass bottle", "Pepsi glass bottle Egypt", "soda bottles Egypt",
    ],
}


def get_json(url: str) -> dict:
    """GET JSON politely: Wikimedia answers 429 (too many requests) if we go too fast, so wait and retry."""
    for attempt in range(5):
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 4:
                raise
            wait = int(e.headers.get("Retry-After") or 0) or 20 * (attempt + 1)
            print(f"  … server busy, waiting {wait} s", flush=True)
            time.sleep(wait)


def search(query: str) -> list[dict]:
    params = {
        "action": "query", "format": "json", "generator": "search", "gsrnamespace": 6, "gsrlimit": PER_QUERY,
        "gsrsearch": f"{query} filetype:bitmap", "prop": "imageinfo", "iiprop": "url|mime|extmetadata", "iiurlwidth": 320,
    }
    data = get_json("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params))
    return list(data.get("query", {}).get("pages", {}).values())


def plain(html_text: str) -> str:
    return re.sub(r"<[^>]+>", "", html_text or "").strip()


def main():
    STAGING.mkdir(parents=True, exist_ok=True)
    sources_path = STAGING / "sources.csv"
    queries_by_material = QUERIES_EGYPT if "egypt" in sys.argv[1:] else QUERIES
    seen = set()
    # Skip photos already downloaded (staging) or already accepted into the training data (dataset/web).
    for path in (sources_path, ML_DIR / "dataset" / "web" / "SOURCES.csv"):
        if path.exists():
            with open(path, encoding="utf-8") as f:
                seen |= {row["title"] for row in csv.DictReader(f)}
    new_file = not sources_path.exists()
    with open(sources_path, "a", newline="", encoding="utf-8") as out:
        w = csv.DictWriter(out, fieldnames=["file", "material", "query", "title", "page", "license", "artist"])
        if new_file:
            w.writeheader()
        for material, queries in queries_by_material.items():
            folder = STAGING / material
            folder.mkdir(exist_ok=True)
            for q in queries:
                try:
                    pages = search(q)
                except Exception as e:  # keep going on a bad query
                    print(f"  ! search failed for {q!r}: {e}")
                    continue
                got = 0
                for p in pages:
                    title = p.get("title", "")
                    info = (p.get("imageinfo") or [{}])[0]
                    if title in seen or info.get("mime") not in ("image/jpeg", "image/png") or not info.get("thumburl"):
                        continue
                    meta = info.get("extmetadata", {})
                    try:
                        req = urllib.request.Request(info["thumburl"], headers={"User-Agent": UA})
                        with urllib.request.urlopen(req, timeout=30) as r:
                            im = Image.open(io.BytesIO(r.read())).convert("RGB")
                    except Exception:
                        continue
                    if min(im.size) < 100:
                        continue
                    seen.add(title)
                    name = f"{material}_{len(list(folder.glob('*.jpg'))):04d}.jpg"
                    im.save(folder / name, quality=90)
                    w.writerow({
                        "file": f"{material}/{name}", "material": material, "query": q, "title": title,
                        "page": info.get("descriptionurl", ""), "license": plain(meta.get("LicenseShortName", {}).get("value")),
                        "artist": plain(meta.get("Artist", {}).get("value"))[:120],
                    })
                    got += 1
                    time.sleep(0.5)
                print(f"{material:<8} {q:<32} +{got}", flush=True)
                time.sleep(3)  # pause between searches so Wikimedia doesn't rate-limit us
                out.flush()
    total = sum(1 for _ in STAGING.glob("*/*.jpg"))
    print(f"\n{total} photos in {STAGING}")


if __name__ == "__main__":
    sys.exit(main())
