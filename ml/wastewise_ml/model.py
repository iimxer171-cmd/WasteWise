"""The network: a pretrained MobileNetV2 (frozen) with a new classification layer for our items."""
from __future__ import annotations

from . import paths  # noqa: F401  (sets TF_USE_LEGACY_KERAS before Keras loads)
import tf_keras as keras

from .paths import IMAGE_SIZE, PRETRAINED_WEIGHTS


def build_model(num_classes: int, pretrained: bool = True, dropout: float = 0.2):
    """
    Input: a 224×224 RGB photo with pixel values 0–255 (the website sends exactly this).
    The Rescaling layer converts to the -1..1 range MobileNetV2 expects, so preprocessing is inside the model
    and the website doesn't have to repeat it.
    Returns (model, base) — base is the MobileNetV2 part, used for fine-tuning.
    """
    inputs = keras.Input((IMAGE_SIZE, IMAGE_SIZE, 3), name="image")
    x = keras.layers.Rescaling(1 / 127.5, offset=-1, name="scale_to_minus1_1")(inputs)
    base = keras.applications.MobileNetV2(
        input_shape=(IMAGE_SIZE, IMAGE_SIZE, 3),
        include_top=False,
        pooling="avg",
        weights=str(PRETRAINED_WEIGHTS) if pretrained else None,
    )
    base.trainable = False
    x = base(x, training=False)  # keep BatchNorm statistics from ImageNet
    x = keras.layers.Dropout(dropout, name="dropout")(x)
    outputs = keras.layers.Dense(num_classes, activation="softmax", name="item")(x)
    return keras.Model(inputs, outputs, name="wastewise_classifier"), base


def compile_model(model, learning_rate: float):
    model.compile(
        optimizer=keras.optimizers.Adam(learning_rate),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )


def unfreeze_top(base, num_layers: int):
    """Fine-tuning: lets the last num_layers of MobileNetV2 learn too. BatchNorm layers stay frozen."""
    base.trainable = True
    for layer in base.layers[:-num_layers]:
        layer.trainable = False
    for layer in base.layers:
        if isinstance(layer, keras.layers.BatchNormalization):
            layer.trainable = False
