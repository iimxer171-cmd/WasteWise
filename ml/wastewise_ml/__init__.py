"""WasteWise scanner training: transfer learning on MobileNetV2 (TrashNet materials, or the 12 catalog items)."""
import os

# Use Keras 2 (tf_keras): the TensorFlow.js converter can only export Keras 2 models.
os.environ.setdefault("TF_USE_LEGACY_KERAS", "1")
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")


def _quiet_tensorflow_warnings():
    """Hide TensorFlow's internal deprecation notices (noise, not results)."""
    import logging
    import warnings

    warnings.filterwarnings("ignore", category=DeprecationWarning)
    warnings.filterwarnings("ignore", message=".*pkg_resources.*")
    logging.getLogger("tensorflow").setLevel(logging.ERROR)
    try:
        import absl.logging

        absl.logging.set_verbosity(absl.logging.ERROR)
    except ImportError:
        pass


_quiet_tensorflow_warnings()
