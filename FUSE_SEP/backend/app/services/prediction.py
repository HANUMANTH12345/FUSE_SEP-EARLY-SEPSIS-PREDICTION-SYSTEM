from typing import Any

import numpy as np

from app.schemas.prediction import ModelSelection, PredictionResult
from app.schemas.sequence import FEATURE_ORDER, SEQUENCE_LENGTH, SequenceInput
from app.services.model_loader import ModelRegistry
from app.services.preprocessing import preprocess_sequence


DECISION_THRESHOLD = 0.15


def _positive_probability(output: Any) -> float:
    values = np.asarray(output)
    if values.shape != (1, 1):
        raise ValueError(
            f"Model must return one binary probability; expected shape (1, 1), "
            f"got {values.shape}."
        )
    if not np.issubdtype(values.dtype, np.number) or np.issubdtype(
        values.dtype, np.complexfloating
    ):
        raise ValueError(f"Model returned a non-numeric output with dtype {values.dtype}.")

    probability = float(values[0, 0])
    if not np.isfinite(probability) or not 0.0 <= probability <= 1.0:
        raise ValueError(
            f"Model returned invalid positive-class probability {probability}; "
            "expected a finite value in [0, 1]."
        )
    return probability


def predict_sequence(
    sequence: SequenceInput,
    model_registry: ModelRegistry,
    model_selection: ModelSelection = "federated",
) -> PredictionResult:
    """Run inference using a model and scaler already loaded in the registry."""
    if model_selection == "federated":
        model = model_registry.primary_model
        model_name = "federated_distilled_student_alpha90.keras"
    elif model_selection == "baseline":
        model = model_registry.baseline_model
        model_name = "federated_supervised_control.keras"
    else:
        raise ValueError(
            f"Invalid model selection {model_selection!r}; "
            "expected 'federated' or 'baseline'."
        )

    model_input = preprocess_sequence(sequence, model_registry.scaler)
    output = model.predict(model_input, verbose=0)
    probability = _positive_probability(output)

    return PredictionResult(
        predicted_probability=probability,
        risk_threshold=DECISION_THRESHOLD,
        risk_flag=probability >= DECISION_THRESHOLD,
        model_name=model_name,
        sequence_length=SEQUENCE_LENGTH,
        feature_order=FEATURE_ORDER,
    )
