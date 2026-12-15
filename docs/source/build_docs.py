"""
Builds the documentation PDF from documentation.template.html.

Fills {{MARKERS}} with real numbers from the latest training run (ml/reports/<date>/metrics.json + report.md)
and the test list from backend/test/*.test.js, writes documentation.html, then prints it to PDF with Microsoft Edge.

    py -3 docs/source/build_docs.py
"""
import html
import json
import re
import subprocess
from datetime import date
from pathlib import Path

SRC = Path(__file__).resolve().parent
ROOT = SRC.parent.parent
REPORTS = ROOT / "ml" / "reports"
OUT_HTML = SRC / "documentation.html"
OUT_PDF = SRC.parent / "WasteWise_Project_Documentation.pdf"
EDGE = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")

run = sorted(p for p in REPORTS.iterdir() if p.is_dir() and (p / "metrics.json").exists())[-1]
m = json.loads((run / "metrics.json").read_text(encoding="utf-8"))
report_md = (run / "report.md").read_text(encoding="utf-8")
scheme = json.loads((ROOT / "ml" / "classes_materials.json").read_text(encoding="utf-8"))
classes = m["settings"]["classes"]
item_labels = {
    "paper": "Paper / Cardboard", "glass-bottle": "Glass Bottle", "aluminum-can-small": "Can 330 ml",
    "aluminum-can-large": "Can 500 ml", "tin-can": "Tin can", "metal-bottle": "Metal bottle",
    "water-bottle-medium": "Bottle 500/600 ml", "water-bottle-large": "Bottle 1.5 L", "water-bottle-small": "Bottle 330 ml",
    "soda-bottle-2l": "Soda 2 L", "plastic-container": "Container", "plastic-bag": "Plastic bag",
}

# Train / val / test counts from the data summary in report.md
counts = {}
for line in report_md.splitlines():
    parts = line.split()
    if len(parts) == 4 and parts[0] in classes and all(p.isdigit() for p in parts[1:]):
        counts[parts[0]] = tuple(int(p) for p in parts[1:])
total = sum(sum(v) for v in counts.values())

pct = lambda x: f"{x * 100:.1f}%"
data_rows = "".join(
    f"<tr><td>{c}</td><td class='num'>{sum(counts[c])}</td><td class='num'>{counts[c][0]}</td><td class='num'>{counts[c][1]}</td>"
    f"<td class='num'>{counts[c][2]}</td><td>{', '.join(item_labels[i] for i in scheme['itemMap'][c]) or '<i>not recyclable</i>'}</td></tr>"
    for c in classes
)
data_rows += (
    f"<tr><td><b>total</b></td><td class='num'><b>{total}</b></td><td class='num'>{sum(v[0] for v in counts.values())}</td>"
    f"<td class='num'>{sum(v[1] for v in counts.values())}</td><td class='num'>{sum(v[2] for v in counts.values())}</td><td></td></tr>"
)
# Where the training photos came from (counted on disk) and how the model did on each source (metrics.json)
DATASET = ROOT / "ml" / "dataset"
count_jpgs = lambda folder: sum(1 for p in folder.rglob("*") if p.suffix.lower() in {".jpg", ".jpeg", ".png"}) if folder.exists() else 0
confirmed = sum(1 for p in (DATASET / "collected").rglob("*.jpg") if "_ai_" not in p.name) if (DATASET / "collected").exists() else 0
web_by_material = {d.name: count_jpgs(d) for d in sorted((DATASET / "web").iterdir()) if d.is_dir()} if (DATASET / "web").exists() else {}
source_rows = (
    f"<tr><td>TrashNet</td><td class='num'>{count_jpgs(DATASET / 'trashnet'):,}</td><td>Public research dataset (MIT licence): single items on a plain background, 6 materials.</td></tr>"
    f"<tr><td>Real-world brand photos</td><td class='num'>{sum(web_by_material.values()):,}</td><td>Wikimedia Commons, reviewed one by one ("
    + ", ".join(f"{k} {v}" for k, v in web_by_material.items()) + ").</td></tr>"
    f"<tr><td>Confirmed on the website</td><td class='num'>{confirmed}</td><td>Photos whose item a user picked when scanning (AI-only labels are not used).</td></tr>"
)
source_names = {"trashnet": "TrashNet", "web": "Real-world brand photos", "collected": "Confirmed on the website", "photos": "Team photos"}
source_acc_rows = "".join(
    f"<tr><td>{source_names.get(s, s)}</td><td class='num'>{r['n']}</td><td class='num'>{pct(r['accuracy'])}</td></tr>"
    for s, r in m.get("by_source", {}).items()
)
si = m.get("size_invariance", {})
size_check = (
    f"Every photo is padded to a square and resized to 224×224 before the model sees it, so its original size and proportions are gone. "
    f"To check, {si.get('photos', 0)} test photos were each predicted at full, half and quarter size: the answer stayed the same for "
    f"<b>{si.get('same_answer', 0):.0%}</b> of them, and the largest probability moved by {si.get('mean_max_prob_change', 0):.1%} on average. "
    "An automated test (TC-49) checks the same on the website. The sizes shown after a scan are the catalog's typical values for the item, "
    "and the scan screen says so."
)

rep = m["report"]
class_rows = "".join(
    f"<tr><td>{c}</td><td class='num'>{rep[c]['precision']:.2f}</td><td class='num'>{rep[c]['recall']:.2f}</td>"
    f"<td class='num'>{rep[c]['f1-score']:.2f}</td><td class='num'>{int(rep[c]['support'])}</td></tr>"
    for c in classes
)

# Biggest confusions, in words
cm = m["confusion"]
pairs = sorted(((cm[i][j], classes[i], classes[j]) for i in range(len(classes)) for j in range(len(classes)) if i != j), reverse=True)[:3]
worst = min(classes, key=lambda c: rep[c]["f1-score"])
confusion_text = (
    "The most frequent mistakes: "
    + "; ".join(f"{n} {a} photo{'s' if n != 1 else ''} predicted as {b}" for n, a, b in pairs if n)
    + f". The weakest class is <b>{worst}</b> (F1 {rep[worst]['f1-score']:.2f}): it has by far the fewest photos "
    f"({sum(counts[worst])}) and contains mixed objects (wrappers, bags, food packaging) that resemble the other classes. "
    "Plastic is sometimes confused with glass, since clear bottles look alike."
)

history = m["history"]
epochs2 = m["settings"]["fine_tune_epochs"] if m["settings"].get("fine_tune_epochs") else 0
epochs_total = len(history["loss"])
epochs2_run = min(epochs2, epochs_total) if epochs2 else 0
epochs1_run = epochs_total - epochs2_run

# Real-world check (run through the website with the exported model; see chapter 8.7)
real = [
    ("Drink cans (several)", "metal 99.8%", "Suggests the metal items first; the user taps the can ✓ (previous model: metal 50%, glass 39%)"),
    ("Cardboard box", "cardboard 95%", "Suggests Paper / Cardboard first ✓"),
    ("Glass beer bottle", "glass 99%", "Suggests Glass Bottle first ✓"),
    ("Clear plastic water bottle", "plastic 95%, glass 5%", "Suggests the plastic bottles first ✓ (previous model: plastic 59%, glass 39%)"),
    ("Black plastic bag", "trash 87%", "Not recognised ✗ — in TrashNet, crumpled bags and wrappers are labelled “trash”"),
    ("Fury 500 ml plastic bottle (product photo, tested by the team)", "glass 98%", "Still looks like glass to the model ✗, even after the team confirmed it once (one photo among 2,899 is too few). Lists Glass Bottle, then the plastic bottles; the user taps 500/600 ml ✓. Since the vision-model second opinion (8.6c): read as plastic, plastic bottles first ✓"),
    ("Flag graphic (not waste)", "paper 99%", "Only suggested; the user can cancel"),
]
real_rows = "".join(f"<tr><td>{a}</td><td>{b}</td><td>{c}</td></tr>" for a, b, c in real)
real_note = (
    "On the five sample photos the retrained scanner put the right material first in four cases (much more confidently than before: cans 50% → 99.8%, plastic bottle 59% → 95%) and missed the plastic bag. The team's own tests found the worst problem: confident wrong answers on photos unlike TrashNet (a plastic product photo at 88% glass, a flag graphic at 100% paper). Since then the material model never awards points by itself; it suggests, and the user confirms. "
    "Five photos are far too few to measure accuracy — they show the kind of mistakes to expect. Real-world accuracy will rise as "
    "the website collects labelled photos from actual use and the team adds its own photos (chapter 12)."
)

# Test list from the test files
module_of = lambda n: (
    "Accounts" if n <= 7 else "Wallet" if n == 8 else "Scan" if n <= 15 else "Rewards" if n <= 20 else "Leaderboard" if n == 21
    else "Contact" if n <= 23 else "AI helper" if n <= 25 else "General" if n == 26 else "AI helper" if n <= 33
    else "Scanner" if n <= 35 else "Trained model"
)
tests = []
for f in sorted((ROOT / "backend" / "test").glob("*.test.js")):
    for mt in re.finditer(r'^test\("(TC-(\d+)b?) ([^"]+)"', f.read_text(encoding="utf-8"), re.M):
        tests.append((int(mt.group(2)), mt.group(1), mt.group(3)))
tests.sort(key=lambda t: (t[0], t[1]))
test_rows = "".join(f"<tr><td>{tid}</td><td>{module_of(n)}</td><td>{html.escape(name)}</td></tr>" for n, tid, name in tests)

values = {
    "DATE": date.today().strftime("%d %B %Y").lstrip("0"),
    "TRAIN_IMAGES": f"{total:,}",
    "TOTAL_IMAGES": f"{total:,}",
    "ACC": pct(m["accuracy"]),
    "TOP3": pct(m["top3_accuracy"]),
    "MACRO_F1": f"{rep['macro avg']['f1-score']:.2f}",
    "WRONG": str(len(m["mistakes"])),
    "TEST_N": str(int(rep["macro avg"]["support"])),
    "DATA_ROWS": data_rows,
    "CLASS_ROWS": class_rows,
    "CONFUSION_TEXT": confusion_text,
    "TRASH_COUNT": str(sum(counts.get("trash", (0,)))),
    "PAPER_COUNT": str(sum(counts.get("paper", (0,)))),
    "EPOCHS1": str(epochs1_run),
    "EPOCHS2": str(epochs2_run),
    "MINUTES": f"{m['settings']['minutes']:.0f}",
    "REAL_ROWS": real_rows,
    "REAL_NOTE": real_note,
    "TEST_ROWS": test_rows,
    "TEST_COUNT": str(len(tests)),
    "SOURCE_ROWS": source_rows,
    "SOURCE_ACC_ROWS": source_acc_rows,
    "SIZE_CHECK": size_check,
    "ACC_TRASHNET": pct(m.get("by_source", {}).get("trashnet", {}).get("accuracy", 0)),
    "ACC_WEB": pct(m.get("by_source", {}).get("web", {}).get("accuracy", 0)),
}
page = (SRC / "documentation.template.html").read_text(encoding="utf-8")
for k, v in values.items():
    page = page.replace("{{" + k + "}}", v)
left = re.findall(r"\{\{[A-Z0-9_]+\}\}", page)
if left:
    raise SystemExit(f"Unfilled markers: {left}")
OUT_HTML.write_text(page, encoding="utf-8")
print(f"run {run.name}: accuracy {values['ACC']}, {len(tests)} tests, {total} photos")

subprocess.run(
    [str(EDGE), "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=10000",
     f"--print-to-pdf={OUT_PDF}", OUT_HTML.as_uri()],
    check=True, capture_output=True,
)
print("PDF:", OUT_PDF, f"{OUT_PDF.stat().st_size / 1024:.0f} KB")
