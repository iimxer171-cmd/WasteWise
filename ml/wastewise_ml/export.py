"""Saving the trained model for Python, and exporting it in TensorFlow.js format for the website's scanner."""
from __future__ import annotations

import json
import shutil
import sys
import types
from datetime import datetime
from pathlib import Path

from .paths import IMAGE_SIZE, WEB_MODEL_DIR


def export_for_website(model, classes: list[str], metrics: dict, out_dir: Path = WEB_MODEL_DIR, item_map: dict | None = None) -> Path:
    """
    Writes model.json + weight files + labels.json into backend/ai-models/wastewise_classifier.
    The website's offline scanner uses this model instead of the generic one whenever this folder exists.
    """
    # The converter imports tensorflow_decision_forests, which has no Windows build and isn't needed to export
    # a Keras model. An empty placeholder module lets the import succeed.
    sys.modules.setdefault("tensorflow_decision_forests", types.ModuleType("tensorflow_decision_forests"))
    import tensorflowjs as tfjs

    out_dir = Path(out_dir)
    tmp = out_dir.with_name(out_dir.name + ".tmp")
    shutil.rmtree(tmp, ignore_errors=True)
    tfjs.converters.save_keras_model(model, str(tmp))
    (tmp / "labels.json").write_text(
        json.dumps(
            {
                "classes": classes,
                # Only for material-level models: which catalog items each class can be.
                **({"itemMap": {c: item_map.get(c, []) for c in classes}} if item_map else {}),
                "imageSize": IMAGE_SIZE,
                "input": "RGB pixels 0-255, resized to imageSize x imageSize (the model rescales them itself)",
                "trainedAt": datetime.now().isoformat(timespec="seconds"),
                "testAccuracy": metrics.get("accuracy"),
                "testTop3Accuracy": metrics.get("top3_accuracy"),
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    # Swap in the new model only once it is completely written.
    shutil.rmtree(out_dir, ignore_errors=True)
    tmp.rename(out_dir)
    return out_dir
