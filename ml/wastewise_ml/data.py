"""Loading the photos, splitting them into train / validation / test, and augmenting the training set."""
from __future__ import annotations

from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from sklearn.model_selection import train_test_split

from .paths import COLLECTED_DIR, IMAGE_EXTENSIONS, IMAGE_SIZE, PHOTOS_DIR, load_classes

MIN_PER_CLASS = 6  # fewer photos than this and a class can't be split into train/val/test


@dataclass
class Split:
    x: np.ndarray            # (n, 224, 224, 3) uint8 pixels
    y: np.ndarray            # (n,) class index
    files: list[Path] = field(default_factory=list)


@dataclass
class Dataset:
    classes: list[str]       # classes actually used, in model output order
    train: Split
    val: Split
    test: Split
    skipped: dict[str, int]  # classes left out for having too few photos → how many they had

    def summary(self) -> str:
        rows = [f"{'class':<22}{'train':>7}{'val':>6}{'test':>6}"]
        for i, c in enumerate(self.classes):
            rows.append(f"{c:<22}{(self.train.y == i).sum():>7}{(self.val.y == i).sum():>6}{(self.test.y == i).sum():>6}")
        rows.append(f"{'total':<22}{len(self.train.y):>7}{len(self.val.y):>6}{len(self.test.y):>6}")
        for c, n in self.skipped.items():
            rows.append(f"skipped {c}: only {n} photo(s), need {MIN_PER_CLASS}")
        return "\n".join(rows)


def is_ai_labelled(path: Path) -> bool:
    """Photos the website saved with a label the AI chose by itself (file name contains _ai_). They may be wrong."""
    return "_ai_" in path.name


def _images_in(folder: Path, include_ai_labelled: bool) -> list[Path]:
    if not folder.is_dir():
        return []
    return sorted(
        p for p in folder.rglob("*")
        if p.suffix.lower() in IMAGE_EXTENSIONS and (include_ai_labelled or not is_ai_labelled(p))
    )


def find_images(
    dirs: list[Path] | None = None,
    classes: list[str] | None = None,
    item_map: dict[str, list[str]] | None = None,
    use_collected: bool = True,
    include_ai_labelled: bool = False,
) -> dict[str, list[Path]]:
    """
    Every photo in <dir>/<class>/ for each dataset folder, grouped by class.

    Photos the website collected (dataset/collected/<item>/) are added too. They are sorted by catalog item, so for a
    material-level scheme (item_map given) each item folder is counted under its material, e.g.
    collected/water-bottle-medium → plastic. Photos labelled by the AI alone are skipped unless include_ai_labelled:
    only photos whose item a user picked (_confirmed_ or _manual_) are trusted.
    """
    dirs = [Path(d) for d in (dirs or [PHOTOS_DIR])]
    found: dict[str, list[Path]] = {c: [] for c in (classes or load_classes())}
    for d in dirs:
        if d.resolve() == COLLECTED_DIR.resolve():
            continue  # handled below, with the AI-label filter
        for cls in found:
            found[cls] += _images_in(d / cls, include_ai_labelled=True)

    def class_for_item(item: str) -> str | None:
        if item_map:
            # The material whose items include this one; prefer a material with the same name (paper → paper).
            owners = [c for c in found if item in (item_map.get(c) or [])]
            return item if item in owners else (owners[0] if owners else (item if item in found else None))
        return item if item in found else None

    # The team's own photos (dataset/photos/<item>/) also count for a material-level model, e.g. Fury photos in
    # photos/water-bottle-medium/ train "plastic". (For the item-level model they are read by the loop above.)
    if item_map and PHOTOS_DIR.is_dir() and PHOTOS_DIR.resolve() not in {d.resolve() for d in dirs}:
        for item_dir in sorted(p for p in PHOTOS_DIR.iterdir() if p.is_dir()):
            cls = class_for_item(item_dir.name)
            if cls:
                found[cls] += _images_in(item_dir, include_ai_labelled=True)

    if use_collected and COLLECTED_DIR.is_dir():
        for item_dir in sorted(p for p in COLLECTED_DIR.iterdir() if p.is_dir()):
            cls = class_for_item(item_dir.name)
            if cls:
                found[cls] += _images_in(item_dir, include_ai_labelled)
    return found


def pad_to_square(im: Image.Image) -> Image.Image:
    """
    Centres the photo on a square canvas filled with the average colour of its edges, instead of squashing it.
    A tall bottle stays tall and a wide one stays wide, so the model learns what objects look like, not the
    photo's proportions. The website does exactly the same before predicting (backend toModelInput).
    """
    w, h = im.size
    if w == h:
        return im
    arr = np.asarray(im)
    edges = np.concatenate([arr[0], arr[-1], arr[:, 0], arr[:, -1]])
    colour = tuple(int(round(v)) for v in edges.mean(axis=0))
    side = max(w, h)
    canvas = Image.new("RGB", (side, side), colour)
    canvas.paste(im, ((side - w) // 2, (side - h) // 2))
    return canvas


RESIZE_MODE = "pad"  # "pad" (default, used by the website) or "squash" (only for comparison experiments)


def load_image(path: Path, size: int = IMAGE_SIZE, mode: str | None = None) -> np.ndarray:
    """Opens any photo, turns it the right way up (phone EXIF rotation), pads it to a square and resizes it."""
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        if (mode or RESIZE_MODE) == "pad":
            im = pad_to_square(im)
        im = im.resize((size, size), Image.BILINEAR)
        return np.asarray(im, dtype=np.uint8)


def load_dataset(
    dirs: list[Path] | None = None,
    val_size: float = 0.15,
    test_size: float = 0.15,
    seed: int = 42,
    classes: list[str] | None = None,
    item_map: dict[str, list[str]] | None = None,
    use_collected: bool = True,
    include_ai_labelled: bool = False,
) -> Dataset:
    """Loads every photo (see find_images) and makes a stratified split (each class appears in every part)."""
    found = find_images(dirs, classes, item_map, use_collected, include_ai_labelled)
    skipped = {c: len(p) for c, p in found.items() if 0 < len(p) < MIN_PER_CLASS}
    classes = [c for c, p in found.items() if len(p) >= MIN_PER_CLASS]
    if len(classes) < 2:
        have = ", ".join(f"{c}={len(p)}" for c, p in found.items() if p) or "no photos at all"
        raise SystemExit(f"Need at least 2 classes with {MIN_PER_CLASS}+ photos each. Found: {have}")

    files, labels = [], []
    for i, c in enumerate(classes):
        files += found[c]
        labels += [i] * len(found[c])
    labels = np.array(labels)

    f_trainval, f_test, y_trainval, y_test = train_test_split(files, labels, test_size=test_size, stratify=labels, random_state=seed)
    rel_val = val_size / (1 - test_size)
    f_train, f_val, y_train, y_val = train_test_split(f_trainval, y_trainval, test_size=rel_val, stratify=y_trainval, random_state=seed)

    def split(fs, ys):
        return Split(np.stack([load_image(f) for f in fs]), np.array(ys), list(fs))

    return Dataset(classes, split(f_train, y_train), split(f_val, y_val), split(f_test, y_test), skipped)


def class_weights(y: np.ndarray, num_classes: int) -> dict[int, float]:
    """Gives rarer classes more weight so the model doesn't just learn the most common item."""
    counts = Counter(y.tolist())
    total = len(y)
    return {i: total / (num_classes * counts[i]) for i in range(num_classes) if counts.get(i)}


def make_tf_dataset(split: Split, batch_size: int, augment: bool, seed: int = 42):
    """A tf.data pipeline. Training data gets random flips, zoom, brightness and contrast changes."""
    import tensorflow as tf

    ds = tf.data.Dataset.from_tensor_slices((split.x, split.y))
    if augment:
        ds = ds.shuffle(len(split.y), seed=seed, reshuffle_each_iteration=True)

        def aug(img, label):
            img = tf.cast(img, tf.float32)
            img = tf.image.random_flip_left_right(img)
            scale = tf.random.uniform([], 0.8, 1.0)  # zoom in by up to 20%
            crop = tf.cast(scale * IMAGE_SIZE, tf.int32)
            img = tf.image.random_crop(img, [crop, crop, 3])
            img = tf.image.resize(img, [IMAGE_SIZE, IMAGE_SIZE])
            img = tf.image.random_brightness(img, 25.0)
            img = tf.image.random_contrast(img, 0.8, 1.2)
            return tf.clip_by_value(img, 0.0, 255.0), label

        ds = ds.map(aug, num_parallel_calls=tf.data.AUTOTUNE)
    else:
        ds = ds.map(lambda img, label: (tf.cast(img, tf.float32), label))
    return ds.batch(batch_size).prefetch(tf.data.AUTOTUNE)
