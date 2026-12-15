"""
Classify photos with a trained model and print the top 3 guesses.

    .venv\\Scripts\\python predict.py path\\to\\photo.jpg [more photos…]
    .venv\\Scripts\\python predict.py --model models\\wastewise_classifier_<date>.keras photo.jpg

Uses the newest model in models/ unless --model is given. Class names come from the website model's labels.json.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import wastewise_ml  # noqa: F401
from wastewise_ml.data import load_image
from wastewise_ml.paths import MODELS_DIR, WEB_MODEL_DIR


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("photos", type=Path, nargs="+")
    ap.add_argument("--model", type=Path, help="a .keras file (default: the newest in models/)")
    ap.add_argument("--labels", type=Path, default=WEB_MODEL_DIR / "labels.json")
    args = ap.parse_args()

    import numpy as np
    import tf_keras as keras

    model_path = args.model or max(MODELS_DIR.glob("*.keras"), key=lambda p: p.stat().st_mtime, default=None)
    if not model_path:
        raise SystemExit("No trained model yet. Run train.py first.")
    classes = json.loads(args.labels.read_text(encoding="utf-8"))["classes"]
    model = keras.models.load_model(model_path)
    print(f"Model: {model_path.name}\n")

    x = np.stack([load_image(p) for p in args.photos]).astype("float32")
    for path, probs in zip(args.photos, model.predict(x, verbose=0)):
        top = np.argsort(-probs)[:3]
        print(path.name)
        for i in top:
            print(f"   {probs[i]:6.1%}  {classes[i]}")


if __name__ == "__main__":
    main()
