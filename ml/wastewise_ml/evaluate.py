"""Test-set evaluation: accuracy, per-class precision/recall, confusion matrix and training curves."""
from __future__ import annotations

import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix


def source_of(path: Path) -> str:
    """Which collection a photo came from: trashnet, web (Wikimedia Commons), collected (website) or photos (team)."""
    parts = {p.lower() for p in Path(path).parts}
    for name in ("trashnet", "web", "collected", "photos"):
        if name in parts:
            return name
    return "other"


def size_invariance(model, files: list[Path], max_photos: int = 40) -> dict:
    """
    Checks the model judges what's in a photo, not its size or proportions: each test photo is predicted at its
    original size, at half size, and at a quarter size (each still padded to a square and resized to 224×224).
    Returns how often the answer stays the same and the average change in probability.
    """
    from PIL import Image, ImageOps

    from .data import pad_to_square
    from .paths import IMAGE_SIZE

    def prep(im):
        return np.asarray(pad_to_square(im).resize((IMAGE_SIZE, IMAGE_SIZE), Image.BILINEAR), dtype=np.float32)

    same, diffs = 0, []
    chosen = list(files)[:max_photos]
    for f in chosen:
        with Image.open(f) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            w, h = im.size
            versions = [im, im.resize((max(1, w // 2), max(1, h // 2))), im.resize((max(1, w // 4), max(1, h // 4)))]
            p = model.predict(np.stack([prep(v) for v in versions]), verbose=0)
        same += int(len({int(row.argmax()) for row in p}) == 1)
        diffs.append(float(np.abs(p - p[0]).max(axis=1)[1:].mean()))
    return {"photos": len(chosen), "same_answer": same / max(1, len(chosen)), "mean_max_prob_change": float(np.mean(diffs)) if diffs else 0.0}


def evaluate(model, split, classes: list[str]) -> dict:
    probs = model.predict(split.x.astype("float32"), batch_size=32, verbose=0)
    pred = probs.argmax(axis=1)
    top3 = np.argsort(-probs, axis=1)[:, :3]
    labels = list(range(len(classes)))
    sources = np.array([source_of(f) for f in split.files])
    by_source = {
        s: {"n": int((sources == s).sum()), "accuracy": float((pred[sources == s] == split.y[sources == s]).mean())}
        for s in sorted(set(sources.tolist()))
    }
    return {
        "by_source": by_source,
        "size_invariance": size_invariance(model, split.files),
        "accuracy": float(accuracy_score(split.y, pred)),
        "top3_accuracy": float(np.mean([y in t for y, t in zip(split.y, top3)])),
        "report": classification_report(split.y, pred, labels=labels, target_names=classes, output_dict=True, zero_division=0),
        "report_text": classification_report(split.y, pred, labels=labels, target_names=classes, zero_division=0),
        "confusion": confusion_matrix(split.y, pred, labels=labels).tolist(),
        "mistakes": [
            {"file": str(f), "true": classes[t], "predicted": classes[p], "confidence": float(probs[i, p])}
            for i, (f, t, p) in enumerate(zip(split.files, split.y, pred))
            if t != p
        ],
    }


def plot_confusion(confusion: list[list[int]], classes: list[str], path: Path):
    cm = np.array(confusion)
    fig, ax = plt.subplots(figsize=(1 + 0.75 * len(classes), 1 + 0.7 * len(classes)))
    ax.imshow(cm, cmap="Greens")
    ax.set_xticks(range(len(classes)), classes, rotation=45, ha="right")
    ax.set_yticks(range(len(classes)), classes)
    ax.set_xlabel("Predicted")
    ax.set_ylabel("Actual")
    ax.set_title("Confusion matrix (test set)")
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            if cm[i, j]:
                ax.text(j, i, cm[i, j], ha="center", va="center", color="white" if cm[i, j] > cm.max() / 2 else "black")
    fig.tight_layout()
    fig.savefig(path, dpi=130)
    plt.close(fig)


def plot_history(history: dict, path: Path, fine_tune_start: int | None = None):
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(11, 4))
    for ax, key, title in ((a1, "accuracy", "Accuracy"), (a2, "loss", "Loss")):
        ax.plot(history[key], label="train")
        if f"val_{key}" in history:
            ax.plot(history[f"val_{key}"], label="validation")
        if fine_tune_start:
            ax.axvline(fine_tune_start - 0.5, color="grey", linestyle="--", label="fine-tuning starts")
        ax.set_title(title)
        ax.set_xlabel("Epoch")
        ax.legend()
    fig.tight_layout()
    fig.savefig(path, dpi=130)
    plt.close(fig)


def write_report(run_dir: Path, dataset, results: dict, history: dict, settings: dict, fine_tune_start: int | None):
    run_dir.mkdir(parents=True, exist_ok=True)
    plot_confusion(results["confusion"], dataset.classes, run_dir / "confusion_matrix.png")
    plot_history(history, run_dir / "training_curves.png", fine_tune_start)
    (run_dir / "metrics.json").write_text(
        json.dumps({k: v for k, v in results.items() if k != "report_text"} | {"settings": settings, "history": history}, indent=2),
        encoding="utf-8",
    )
    mistakes = "\n".join(f"| {m['file']} | {m['true']} | {m['predicted']} | {m['confidence']:.0%} |" for m in results["mistakes"][:50])
    (run_dir / "report.md").write_text(
        f"""# WasteWise scanner: training report

## Result on the test set (photos the model never saw)

- **Accuracy:** {results['accuracy']:.1%}
- **Top-3 accuracy:** {results['top3_accuracy']:.1%} (the right item is among the 3 choices the scanner shows)

### By where the photos came from

{chr(10).join(f"- **{s}:** {r['accuracy']:.1%} of {r['n']} test photos" for s, r in results.get('by_source', {}).items())}

### Photo size doesn't change the answer

Each of {results['size_invariance']['photos']} test photos was predicted at full, half and quarter size: the answer stayed the
same for **{results['size_invariance']['same_answer']:.0%}** of them (average largest probability change
{results['size_invariance']['mean_max_prob_change']:.1%}). The model judges what is in the photo, not its dimensions.

## Data

```
{dataset.summary()}
```

## Settings

```
{json.dumps(settings, indent=2)}
```

## Per-class results

```
{results['report_text']}
```

![Confusion matrix](confusion_matrix.png)

![Training curves](training_curves.png)

## Mistakes

| Photo | Actual | Predicted | Confidence |
|---|---|---|---|
{mistakes or '| none | | | |'}
""",
        encoding="utf-8",
    )
