"""Where everything lives. All paths are relative to the WasteWise folder, so the project can be moved."""
import json
from pathlib import Path

ML_DIR = Path(__file__).resolve().parent.parent
ROOT = ML_DIR.parent

DATASET_DIR = ML_DIR / "dataset"
PHOTOS_DIR = DATASET_DIR / "photos"        # photos the team takes, sorted into class folders
COLLECTED_DIR = DATASET_DIR / "collected"  # photos the website saves when users confirm a scan
PRETRAINED_WEIGHTS = ML_DIR / "pretrained" / "mobilenet_v2_weights_tf_dim_ordering_tf_kernels_1.0_224_no_top.h5"
MODELS_DIR = ML_DIR / "models"             # full Keras models, for Python
REPORTS_DIR = ML_DIR / "reports"           # accuracy, confusion matrix, charts per training run
WEB_MODEL_DIR = ROOT / "backend" / "ai-models" / "wastewise_classifier"  # what the website's scanner loads

IMAGE_SIZE = 224
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


ITEM_CLASSES_FILE = ML_DIR / "classes.json"                 # one class per catalog item (your own photos)
MATERIAL_CLASSES_FILE = ML_DIR / "classes_materials.json"   # six materials (TrashNet)
TRASHNET_DIR = DATASET_DIR / "trashnet"
WEB_DIR = DATASET_DIR / "web"  # reviewed real-world photos (brands, cans, bottles) from Wikimedia Commons, by material


def load_scheme(path: Path | str = ITEM_CLASSES_FILE) -> dict:
    """
    A class scheme: {"classes": [...], "itemMap": {class: [catalog item keys]} or None}.
    With no itemMap, the class names are the catalog item keys themselves (plus not_recyclable).
    """
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    return {"classes": data["classes"], "itemMap": data.get("itemMap")}


def load_classes(path: Path | str = ITEM_CLASSES_FILE) -> list[str]:
    """The class list of a scheme, in a fixed order."""
    return load_scheme(path)["classes"]
