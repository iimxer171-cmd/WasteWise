# WasteWise scanner: machine learning

Trains the image classifier the website's scanner uses. **Transfer learning**: a MobileNetV2 pretrained on ImageNet,
frozen, with a new output layer trained on six materials (or, with your own photos, the 12 catalog items), then the top 30
MobileNetV2 layers fine-tuned. Photos are **padded to a square, not squashed**, so the model learns objects' real shapes and
can't use a photo's size or proportions as a clue (checked in every report). Training, evaluation and export run offline.

```
ml/
├── WasteWise_Scanner_Training.ipynb   the notebook: data → split → model → train → evaluate → export
├── train.py / train.bat               the same pipeline from the command line
├── predict.py                         classify photos with a trained model (top 3 guesses)
├── classes.json                       item-level classes (12 catalog items + not_recyclable), for your own photos
├── classes_materials.json             material-level classes for TrashNet, with the material → item map
├── tools/fetch_commons.py             downloads candidate brand photos from Wikimedia Commons (needs internet)
├── tools/review_web.py                contact sheets for reviewing them by eye; relabel; accept
├── wastewise_ml/                      the code both use
│   ├── data.py      loading photos, stratified split, augmentation, class weights
│   ├── model.py     MobileNetV2 + new layer, fine-tuning
│   ├── evaluate.py  accuracy, top-3, per-class report, confusion matrix, charts, report.md
│   └── export.py    saves the TensorFlow.js model for the website
├── dataset/
│   ├── trashnet/<material>/ TrashNet photos (2,527)
│   ├── web/<material>/      308 reviewed real-world brand photos (Coca-Cola, Pepsi, Fanta, Sprite, 7UP, Mirinda,
│   │                        Schweppes, Red Bull, Monster, water brands) + SOURCES.csv (author, licence)
│   ├── photos/<class>/      ← PUT YOUR TEAM'S PHOTOS HERE
│   └── collected/<item>/    ← the website saves photos of awarded scans here automatically (user-confirmed
│                            ones are used for training; AI-only labels are skipped)
├── pretrained/              MobileNetV2 ImageNet weights (so training works offline)
├── models/                  trained Keras models (created by training)
├── reports/<date>/          report.md, confusion_matrix.png, training_curves.png, metrics.json per run
└── .venv/                   Python 3.12 + TensorFlow 2.19 (this computer only)
```

## Current model: TrashNet + real-world brand photos

The website uses a model trained by this pipeline on **TrashNet** (Thung & Yang, 2016, MIT licence,
github.com/garythung/trashnet, 2,527 photos of six materials on plain backgrounds) plus **308 reviewed real-world photos**
of drink cans and bottles from Wikimedia Commons (`dataset/web/`, free licences listed in `SOURCES.csv`).

- **Test accuracy 86.4%**, top-3 98.9%, on 435 photos it never saw; **85.5% on the real-world photos**. Full report:
  `reports/2026-12-12_10-52-18/report.md`. This run added 62 reviewed photos of drinks and tins popular in Egypt
  (`tools/fetch_commons.py egypt`, then review). Adding photos reshuffles the test split, so old and new models were also compared
  on the 277 test photos neither had trained on: **87.4% vs 86.3%**, equal on the real-world ones, so it is a small gain. The
  previous model (83.3%, 10 December, the run in the notebook's HTML export) is kept in `backend/ai-models/wastewise_classifier.previous-2026-12-10`.
  Clear and coloured plastic bottles are still sometimes read as glass (the Fury product photo still is); the team's own photos are the next step.
- **On the website the scanner has a second opinion:** when this model is less than 99% sure, Qwen3-VL 8B (the AI helper's
  vision-language model) looks at the photo too (``backend/src/services/HybridVisionService.js``). On the same 277 unseen test
  photos: this model 87.0%, Qwen3-VL 92.4%, both together 94.6%; all 15 real-world photos and the Fury bottle right.
  Overall accuracy is lower than the old 88.7% because the test set now includes the much harder real-world photos.
- **Photo size doesn't decide the answer:** the report re-scores 40 test photos at full, half and quarter size; 95% keep the
  same answer. Photos are padded, not stretched, so the shape the model sees is the object's real shape.
- It knows **materials**, not exact items (`classes_materials.json` maps each material to catalog items). It never awards by
  itself: it lists its guesses (plus the look-alike material, e.g. plastic when it says glass) and the user taps the item;
  "trash" means not recyclable. The website saves each confirmed photo, and training uses them (AI-only labels are skipped).
- Experiments (same test photos): padding vs squashing made no real difference; fine-tuning 60 layers for 12 epochs scored best.

Retrain with `train.bat --trashnet --fine-tune-epochs 12 --fine-tune-layers 60`, or run the notebook.

## Adding more brands (Fury, Big Cola, Baraka, Siwa…)

Local brands like **Fury** have no free photos online, so add your own:

1. Photograph the item (several angles, backgrounds and lighting; 20+ photos per product helps).
2. Put the photos in `dataset/photos/<item>/` using the catalog item they are, e.g. a Fury 500 ml plastic bottle →
   `dataset/photos/water-bottle-medium/`, a 330 ml can → `dataset/photos/aluminum-can-small/`.
   For the material model each item folder counts toward its material (plastic, metal, glass…).
3. Or just scan them on the website and tap the right item: the photo is saved to `dataset/collected/` automatically.
4. Retrain (`train.bat --trashnet --fine-tune-epochs 8`, or the notebook) and restart the website.

To add more free photos from Wikimedia Commons: add search terms to `tools/fetch_commons.py`, run it, then
`tools/review_web.py sheets` and review every photo before `accept` (searches return many wrong pictures).

## 1. Collect photos (for an item-level model)

Put photos in `dataset/photos/<class>/`, one folder per class. Folder names must match `classes.json`:

| Folder | What to photograph |
|---|---|
| `water-bottle-small` | 330 ml plastic water bottles |
| `water-bottle-medium` | 500 ml plastic water bottles |
| `water-bottle-large` | 1.5 L plastic water bottles |
| `soda-bottle-2l` | 2 L plastic soda bottles |
| `plastic-bag` | plastic bags |
| `plastic-container` | plastic food containers, tubs, trays |
| `aluminum-can-small` | 330 ml drink cans |
| `aluminum-can-large` | 500 ml drink cans |
| `tin-can` | steel food cans |
| `metal-bottle` | reusable metal bottles |
| `paper` | paper, cardboard, cartons, newspapers |
| `glass-bottle` | glass bottles |
| `not_recyclable` | everything else: phones, food, hands, shoes, desks, empty backgrounds |

- **How many:** at least 6 per class to be included at all; 50–150 per class for a useful model.
- **Variety matters more than quantity:** different backgrounds, lighting, angles, distances; crushed and clean items; labels facing different ways.
- **Split the work:** 13 classes × 60 photos ≈ 800 photos. With 10 team members that's about 80 photos each.
- **Sizes are hard:** a 500 ml bottle close up looks like a 1.5 L one far away. Photograph bottles at a similar distance, or accept that the scanner will sometimes ask the user to pick the size.
- Any of JPG, PNG, BMP or WEBP works; phone photos are turned the right way up automatically.

The website also adds training data as it's used: each awarded scan's photo is saved to `dataset/collected/<item>/`.
The file name says how it was labelled: `_confirmed_` and `_manual_` mean a user picked the item; `_ai_` means the
model was sure. Glance through the `_ai_` ones and delete any that are wrong before training.
(Turn saving off with `SAVE_TRAINING_PHOTOS=false` in `backend/.env`.)

## 2. Train

**Notebook** (best for the course: code, charts and results together): double-click `notebook.bat`, then in JupyterLab
choose *Run → Run All Cells*. Change settings in the first code cell.

**Command line:** double-click `train.bat`, or:

```
cd ml
.venv\Scripts\python train.py                        # 15 epochs, then evaluate and export
.venv\Scripts\python train.py --fine-tune-epochs 5   # also fine-tune MobileNetV2
.venv\Scripts\python train.py --help                 # all options
```

On this computer (Ryzen 5 5600) a few hundred photos train in a few minutes, no GPU needed.

Each run writes `reports/<date>/report.md` with test accuracy, top-3 accuracy, per-class precision/recall/F1,
the confusion matrix, training curves and a list of misclassified photos. Use these in the documentation.

## 3. Use it on the website

Training exports the model to `backend/ai-models/wastewise_classifier/`. **Restart the backend**; it prints
`Scanner: your trained model (…, test accuracy …%)`. From then on the scanner uses it:

| Model output | What the website does |
|---|---|
| one item at 85%+ (item-level model only) | awards the points at once |
| `not_recyclable` at 60%+ | "not recognised", offers the full list |
| otherwise | shows the likely items (8%+, up to 4) for the user to pick |

To go back to the generic MobileNet, delete the `backend/ai-models/wastewise_classifier` folder and restart.

To check single photos: `.venv\Scripts\python predict.py path\to\photo.jpg`

## How the pieces fit

```
photos → wastewise_ml/data.py → MobileNetV2 + Dense (Keras) → train → evaluate → export (TensorFlow.js)
                                                                                     │
   website scan → backend LocalVisionService loads backend/ai-models/wastewise_classifier
                → user confirms → photo saved to ml/dataset/collected → next training run
```

The model takes raw 224×224 RGB pixels (0–255) and does its own rescaling, so Python and the website feed it the
same way. Checked: the same photos give the same top answer in Python and on the website, within about 2 percentage points.

## Setup notes

- Python **3.12** was installed next to your Python 3.14 (TensorFlow doesn't support 3.14 yet). `python` still runs 3.14;
  this project always uses `ml\.venv\Scripts\python.exe`.
- Packages: `requirements.txt`, plus `tensorflowjs` installed with `--no-deps` (one of its dependencies has no Windows build;
  `wastewise_ml/export.py` works around it).
- `.venv` only works on this computer. The **website doesn't need Python**: the presentation computer only needs the exported
  model in `backend/ai-models/wastewise_classifier`, which is plain files.
- To rebuild the environment on another computer (needs internet once):
  ```
  py -3.12 -m venv .venv
  .venv\Scripts\python -m pip install -r requirements.txt
  .venv\Scripts\python -m pip install --no-deps tensorflowjs==4.22.0
  ```
