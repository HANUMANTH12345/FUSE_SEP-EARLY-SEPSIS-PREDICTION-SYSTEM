from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import tensorflow as tf


BACKEND_DIR = Path(__file__).resolve().parents[2]
ARTIFACTS_DIR = BACKEND_DIR / "artifacts"
PRIMARY_MODEL_PATH = ARTIFACTS_DIR / "federated_distilled_student_alpha90.keras"
BASELINE_MODEL_PATH = ARTIFACTS_DIR / "federated_supervised_control.keras"
SCALER_PATH = ARTIFACTS_DIR / "scaler.pkl"
EXPECTED_INPUT_SHAPE = (None, 12, 5)


@dataclass(frozen=True)
class ModelRegistry:
    primary_model: tf.keras.Model
    baseline_model: tf.keras.Model
    scaler: Any
    primary_input_shape: tuple[int | None, ...]
    baseline_input_shape: tuple[int | None, ...]
    primary_parameter_count: int
    baseline_parameter_count: int


def _single_input_shape(model: tf.keras.Model, model_name: str) -> tuple[int | None, ...]:
    input_shape = model.input_shape
    if isinstance(input_shape, list):
        if len(input_shape) != 1:
            raise ValueError(f"{model_name} must have exactly one input; got {len(input_shape)}.")
        input_shape = input_shape[0]
    return tuple(None if dimension is None else int(dimension) for dimension in input_shape)


def _load_keras_model(model_path: Path) -> tf.keras.Model:
    if not model_path.is_file():
        raise FileNotFoundError(f"Required model artifact not found: {model_path}")
    return tf.keras.models.load_model(model_path, compile=False)


def _validate_input_shape(
    model_name: str, input_shape: tuple[int | None, ...]
) -> None:
    if input_shape != EXPECTED_INPUT_SHAPE:
        raise ValueError(
            f"{model_name} has input shape {input_shape}; "
            f"expected {EXPECTED_INPUT_SHAPE}."
        )


def load_model_registry() -> ModelRegistry:
    """Load and validate the required artifacts for one application startup."""
    primary_model = _load_keras_model(PRIMARY_MODEL_PATH)
    baseline_model = _load_keras_model(BASELINE_MODEL_PATH)

    primary_input_shape = _single_input_shape(primary_model, PRIMARY_MODEL_PATH.name)
    baseline_input_shape = _single_input_shape(baseline_model, BASELINE_MODEL_PATH.name)
    _validate_input_shape(PRIMARY_MODEL_PATH.name, primary_input_shape)
    _validate_input_shape(BASELINE_MODEL_PATH.name, baseline_input_shape)

    if not SCALER_PATH.is_file():
        raise FileNotFoundError(f"Required scaler artifact not found: {SCALER_PATH}")
    scaler = joblib.load(SCALER_PATH)
    if not callable(getattr(scaler, "transform", None)):
        raise TypeError(f"Loaded scaler artifact has no transform method: {SCALER_PATH}")

    return ModelRegistry(
        primary_model=primary_model,
        baseline_model=baseline_model,
        scaler=scaler,
        primary_input_shape=primary_input_shape,
        baseline_input_shape=baseline_input_shape,
        primary_parameter_count=primary_model.count_params(),
        baseline_parameter_count=baseline_model.count_params(),
    )
