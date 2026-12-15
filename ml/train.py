"""
Train the WasteWise scanner on your photos, evaluate it, and export it for the website.

    .venv\\Scripts\\python train.py                      # train, evaluate, export
    .venv\\Scripts\\python train.py --fine-tune-epochs 5 # also fine-tune the top of MobileNetV2
    .venv\\Scripts\\python train.py --no-export          # train and evaluate only
    .venv\\Scripts\\python train.py --trashnet           # train on the public TrashNet photos (6 materials)

Photos are read from dataset/photos/<class>/ (class names: classes.json).
With --trashnet: dataset/trashnet/<material>/ with classes_materials.json.
Either way, photos users confirmed on the website (dataset/collected/<item>/) are added; photos the AI
labelled by itself are skipped, because they may be wrong.
"""
from __future__ import annotations

import argparse
import time
from datetime import datetime
from pathlib import Path

import matplotlib

matplotlib.use("Agg")  # charts go to files; no window needed

import wastewise_ml  # noqa: F401  (sets Keras 2 before TensorFlow loads)
from wastewise_ml.data import class_weights, load_dataset, make_tf_dataset
from wastewise_ml.evaluate import evaluate, write_report
from wastewise_ml.export import export_for_website
from wastewise_ml.model import build_model, compile_model, unfreeze_top
from wastewise_ml.paths import ITEM_CLASSES_FILE, MATERIAL_CLASSES_FILE, MODELS_DIR, REPORTS_DIR, TRASHNET_DIR, WEB_DIR, WEB_MODEL_DIR, load_scheme


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--epochs", type=int, default=15, help="epochs training only the new layer (default 15)")
    ap.add_argument("--fine-tune-epochs", type=int, default=0, help="extra epochs also training the top of MobileNetV2 (default 0)")
    ap.add_argument("--fine-tune-layers", type=int, default=30, help="how many MobileNetV2 layers to unfreeze (default 30)")
    ap.add_argument("--batch-size", type=int, default=16)
    ap.add_argument("--learning-rate", type=float, default=1e-3)
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--data", type=Path, nargs="*", help="dataset folders (default: dataset/photos); dataset/collected is always added")
    ap.add_argument("--no-collected", action="store_true", help="leave out the photos the website collected")
    ap.add_argument("--include-ai-labelled", action="store_true", help="also use collected photos labelled by the AI alone (may be wrong)")
    ap.add_argument("--classes", type=Path, default=ITEM_CLASSES_FILE, help="class scheme file (default: classes.json)")
    ap.add_argument("--trashnet", action="store_true", help="shortcut for --classes classes_materials.json --data dataset/trashnet dataset/web")
    ap.add_argument("--export-to", type=Path, default=WEB_MODEL_DIR, help="where the website model is written")
    ap.add_argument("--no-export", action="store_true", help="don't update the website's model")
    ap.add_argument("--resize", choices=["pad", "squash"], default="pad",
                    help="pad photos to a square (default, what the website does) or squash them (comparison only)")
    args = ap.parse_args()
    if args.trashnet:
        args.classes, args.data = MATERIAL_CLASSES_FILE, args.data or [TRASHNET_DIR, WEB_DIR]
    scheme = load_scheme(args.classes)
    from wastewise_ml import data as data_module
    data_module.RESIZE_MODE = args.resize
    if args.resize != "pad" and not args.no_export:
        raise SystemExit("--resize squash is for comparison only (the website pads photos). Add --no-export.")

    import tf_keras as keras

    keras.utils.set_random_seed(args.seed)
    started = time.time()

    print("Loading photos…")
    ds = load_dataset(
        args.data, seed=args.seed, classes=scheme["classes"], item_map=scheme["itemMap"],
        use_collected=not args.no_collected, include_ai_labelled=args.include_ai_labelled,
    )
    print(ds.summary(), "\n")
    n = len(ds.classes)

    model, base = build_model(n)
    train = make_tf_dataset(ds.train, args.batch_size, augment=True, seed=args.seed)
    val = make_tf_dataset(ds.val, args.batch_size, augment=False)
    weights = class_weights(ds.train.y, n)
    stop = keras.callbacks.EarlyStopping(monitor="val_loss", patience=4, restore_best_weights=True)

    print(f"Stage 1: training the new output layer ({args.epochs} epochs max)…")
    compile_model(model, args.learning_rate)
    h1 = model.fit(train, validation_data=val, epochs=args.epochs, class_weight=weights, callbacks=[stop], verbose=2).history
    history = {k: list(v) for k, v in h1.items()}
    fine_tune_start = None

    if args.fine_tune_epochs > 0:
        print(f"\nStage 2: fine-tuning the last {args.fine_tune_layers} MobileNetV2 layers ({args.fine_tune_epochs} epochs max)…")
        fine_tune_start = len(history["loss"])
        unfreeze_top(base, args.fine_tune_layers)
        compile_model(model, args.learning_rate / 100)  # small steps so the pretrained features aren't destroyed
        h2 = model.fit(train, validation_data=val, epochs=args.fine_tune_epochs, class_weight=weights, callbacks=[stop], verbose=2).history
        for k, v in h2.items():
            history[k] += list(v)

    print("\nEvaluating on the test set…")
    results = evaluate(model, ds.test, ds.classes)
    print(results["report_text"])
    print(f"Test accuracy: {results['accuracy']:.1%}   top-3: {results['top3_accuracy']:.1%}")
    for source, r in results["by_source"].items():
        print(f"   {source:<10} {r['accuracy']:.1%} of {r['n']} test photos")

    stamp = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
    def plain(v):  # Paths → text so the settings can be saved as JSON
        return str(v) if isinstance(v, Path) else [plain(x) for x in v] if isinstance(v, list) else v

    settings = {k: plain(v) for k, v in vars(args).items()} | {"classes": ds.classes, "minutes": round((time.time() - started) / 60, 1)}
    run_dir = REPORTS_DIR / stamp
    write_report(run_dir, ds, results, history, settings, fine_tune_start)

    MODELS_DIR.mkdir(exist_ok=True)
    model_path = MODELS_DIR / f"wastewise_classifier_{stamp}.keras"
    model.save(model_path)
    print(f"\nReport:       {run_dir / 'report.md'}")
    print(f"Keras model:  {model_path}")

    if not args.no_export:
        out = export_for_website(model, ds.classes, results, args.export_to, item_map=scheme["itemMap"])
        print(f"Website model: {out}  (restart the backend to use it)")


if __name__ == "__main__":
    main()
