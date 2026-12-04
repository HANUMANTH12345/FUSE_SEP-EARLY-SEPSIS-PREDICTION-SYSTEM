import unittest
from pathlib import Path

import joblib
import numpy as np
from pydantic import ValidationError
from sklearn.preprocessing import StandardScaler

from app.schemas.sequence import FEATURE_ORDER, SequenceInput
from app.services.model_loader import SCALER_PATH
from app.services.preprocessing import preprocess_sequence


class SequenceInputTests(unittest.TestCase):
    def setUp(self) -> None:
        self.observations = [
            [80 + row, 97, 120, 85, 16]
            for row in range(12)
        ]
        self.payload = {
            "feature_order": list(FEATURE_ORDER),
            "observations": self.observations,
        }

    def test_accepts_valid_twelve_by_five_sequence(self) -> None:
        sequence = SequenceInput.model_validate(self.payload)
        self.assertEqual(len(sequence.observations), 12)
        self.assertTrue(all(len(row) == 5 for row in sequence.observations))

    def test_rejects_fewer_than_twelve_observations(self) -> None:
        self.payload["observations"] = self.observations[:11]
        with self.assertRaises(ValidationError):
            SequenceInput.model_validate(self.payload)

    def test_rejects_more_than_twelve_observations(self) -> None:
        self.payload["observations"] = self.observations + [[80, 97, 120, 85, 16]]
        with self.assertRaises(ValidationError):
            SequenceInput.model_validate(self.payload)

    def test_rejects_missing_feature_value(self) -> None:
        self.payload["observations"][0] = [80, 97, 120, 85]
        with self.assertRaises(ValidationError):
            SequenceInput.model_validate(self.payload)

    def test_rejects_non_numeric_value(self) -> None:
        self.payload["observations"][0][0] = "not-a-number"
        with self.assertRaises(ValidationError):
            SequenceInput.model_validate(self.payload)

    def test_rejects_nan(self) -> None:
        self.payload["observations"][0][0] = float("nan")
        with self.assertRaises(ValidationError):
            SequenceInput.model_validate(self.payload)

    def test_rejects_infinity(self) -> None:
        self.payload["observations"][0][0] = float("inf")
        with self.assertRaises(ValidationError):
            SequenceInput.model_validate(self.payload)

    def test_rejects_incorrect_feature_order(self) -> None:
        self.payload["feature_order"] = ["O2Sat", "HR", "SBP", "MAP", "Resp"]
        with self.assertRaises(ValidationError):
            SequenceInput.model_validate(self.payload)

    def test_rejects_missing_feature_from_order(self) -> None:
        self.payload["feature_order"] = ["HR", "O2Sat", "SBP", "MAP"]
        with self.assertRaises(ValidationError):
            SequenceInput.model_validate(self.payload)

    def test_rejects_observation_object_instead_of_ordered_values(self) -> None:
        self.payload["observations"][0] = {
            "HR": 80,
            "O2Sat": 97,
            "SBP": 120,
            "MAP": 85,
            "Resp": 16,
        }
        with self.assertRaises(ValidationError):
            SequenceInput.model_validate(self.payload)


class PreprocessingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        if not Path(SCALER_PATH).is_file():
            raise FileNotFoundError(SCALER_PATH)
        cls.scaler = joblib.load(SCALER_PATH)
        if not isinstance(cls.scaler, StandardScaler):
            raise TypeError(f"Expected StandardScaler, got {type(cls.scaler).__name__}.")

    def test_returns_finite_scaled_batch_with_model_input_shape(self) -> None:
        payload = {
            "feature_order": list(FEATURE_ORDER),
            "observations": [
                [80 + row, 97, 120, 85, 16]
                for row in range(12)
            ],
        }
        sequence = SequenceInput.model_validate(payload)

        model_input = preprocess_sequence(sequence, self.scaler)

        self.assertEqual(model_input.shape, (1, 12, 5))
        self.assertTrue(np.isfinite(model_input).all())

    def test_scaling_uses_the_declared_feature_order(self) -> None:
        observations = [
            [80 + row, 97 + row, 120 + row, 85 + row, 16 + row]
            for row in range(12)
        ]
        sequence = SequenceInput.model_validate(
            {"feature_order": list(FEATURE_ORDER), "observations": observations}
        )

        model_input = preprocess_sequence(sequence, self.scaler)
        expected = self.scaler.transform(np.asarray(observations, dtype=np.float64))

        np.testing.assert_allclose(model_input[0], expected)


if __name__ == "__main__":
    unittest.main()
