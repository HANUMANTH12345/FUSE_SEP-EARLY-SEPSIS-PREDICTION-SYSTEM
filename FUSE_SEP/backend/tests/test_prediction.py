import unittest
from types import SimpleNamespace
from unittest.mock import Mock

import numpy as np

from app.schemas.prediction import PredictionResult
from app.schemas.sequence import FEATURE_ORDER, SequenceInput
from app.services.prediction import DECISION_THRESHOLD, predict_sequence


class PredictionServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.observations = [
            [80 + row, 97 + row, 120 + row, 85 + row, 16 + row]
            for row in range(12)
        ]
        self.sequence = SequenceInput.model_validate(
            {
                "feature_order": list(FEATURE_ORDER),
                "observations": self.observations,
            }
        )
        self.scaler = Mock()
        self.scaler.transform.side_effect = lambda values: values
        self.federated_model = Mock()
        self.baseline_model = Mock()
        self.registry = SimpleNamespace(
            primary_model=self.federated_model,
            baseline_model=self.baseline_model,
            scaler=self.scaler,
        )

    def test_defaults_to_federated_model(self) -> None:
        self.federated_model.predict.return_value = np.array([[0.7]])

        result = predict_sequence(self.sequence, self.registry)

        self.assertEqual(result.model_name, "federated_distilled_student_alpha90.keras")
        self.federated_model.predict.assert_called_once()
        self.baseline_model.predict.assert_not_called()

    def test_uses_baseline_only_when_requested(self) -> None:
        self.baseline_model.predict.return_value = np.array([[0.2]])

        result = predict_sequence(self.sequence, self.registry, "baseline")

        self.assertEqual(result.model_name, "federated_supervised_control.keras")
        self.baseline_model.predict.assert_called_once()
        self.federated_model.predict.assert_not_called()

    def test_probability_at_threshold_is_elevated_risk(self) -> None:
        self.federated_model.predict.return_value = np.array([[DECISION_THRESHOLD]])

        result = predict_sequence(self.sequence, self.registry)

        self.assertTrue(result.risk_flag)
        self.assertEqual(result.risk_threshold, 0.15)

    def test_probability_below_threshold_is_lower_predicted_risk(self) -> None:
        self.federated_model.predict.return_value = np.array([[0.1499]])

        result = predict_sequence(self.sequence, self.registry)

        self.assertFalse(result.risk_flag)

    def test_rejects_invalid_model_selection_before_inference(self) -> None:
        with self.assertRaisesRegex(ValueError, "expected 'federated' or 'baseline'"):
            predict_sequence(self.sequence, self.registry, "unknown")  # type: ignore[arg-type]

        self.federated_model.predict.assert_not_called()
        self.baseline_model.predict.assert_not_called()
        self.scaler.transform.assert_not_called()

    def test_rejects_invalid_probability_outputs(self) -> None:
        invalid_outputs = (
            np.array([[np.nan]]),
            np.array([[np.inf]]),
            np.array([[-0.1]]),
            np.array([[1.1]]),
        )
        for output in invalid_outputs:
            with self.subTest(output=output):
                self.federated_model.predict.return_value = output
                with self.assertRaisesRegex(ValueError, "invalid positive-class probability"):
                    predict_sequence(self.sequence, self.registry)

    def test_rejects_unexpected_model_output_shape(self) -> None:
        self.federated_model.predict.return_value = np.array([[0.2, 0.8]])

        with self.assertRaisesRegex(ValueError, "expected shape \\(1, 1\\)"):
            predict_sequence(self.sequence, self.registry)

    def test_preprocesses_with_registry_scaler_before_inference(self) -> None:
        self.federated_model.predict.return_value = np.array([[0.6]])
        expected_observations = np.asarray(self.observations, dtype=np.float64)
        original_observations = self.sequence.observations

        predict_sequence(self.sequence, self.registry)

        self.assertEqual(self.sequence.observations, original_observations)
        self.scaler.transform.assert_called_once()
        scaled_input = self.scaler.transform.call_args.args[0]
        np.testing.assert_array_equal(scaled_input, expected_observations)
        model_input = self.federated_model.predict.call_args.args[0]
        self.assertEqual(model_input.shape, (1, 12, 5))
        np.testing.assert_array_equal(model_input[0], expected_observations)

    def test_returns_valid_response_metadata(self) -> None:
        self.federated_model.predict.return_value = np.array([[0.6]])

        result = predict_sequence(self.sequence, self.registry)

        self.assertIsInstance(result, PredictionResult)
        self.assertEqual(result.sequence_length, 12)
        self.assertEqual(result.feature_order, FEATURE_ORDER)
        self.assertEqual(result.predicted_probability, 0.6)
        self.assertEqual(result.risk_threshold, 0.15)
        self.assertTrue(result.risk_flag)


if __name__ == "__main__":
    unittest.main()
