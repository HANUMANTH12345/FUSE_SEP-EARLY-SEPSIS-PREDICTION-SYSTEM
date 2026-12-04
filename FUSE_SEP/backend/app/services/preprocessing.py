import numpy as np
from numpy.typing import NDArray
from sklearn.base import TransformerMixin

from app.schemas.sequence import FEATURE_ORDER, SEQUENCE_LENGTH, SequenceInput


def preprocess_sequence(
    sequence: SequenceInput,
    scaler: TransformerMixin,
) -> NDArray[np.float64]:
    """Scale a validated sequence and return a model-ready batch of shape (1, 12, 5)."""
    observations = np.asarray(sequence.observations, dtype=np.float64).reshape(
        SEQUENCE_LENGTH,
        len(FEATURE_ORDER),
    )
    scaled_observations = np.asarray(scaler.transform(observations), dtype=np.float64)

    expected_shape = (SEQUENCE_LENGTH, len(FEATURE_ORDER))
    if scaled_observations.shape != expected_shape:
        raise ValueError(
            f"Scaler returned shape {scaled_observations.shape}; expected {expected_shape}."
        )
    if not np.isfinite(scaled_observations).all():
        raise ValueError("Scaler returned non-finite values.")

    return scaled_observations.reshape(1, SEQUENCE_LENGTH, len(FEATURE_ORDER))
