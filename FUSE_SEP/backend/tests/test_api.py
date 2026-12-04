import asyncio
import json
import unittest
from types import SimpleNamespace
from unittest.mock import Mock

import numpy as np

from app.main import app


async def _asgi_request(
    method: str,
    path: str,
    payload: dict | None = None,
    origin: str | None = None,
):
    body = json.dumps(payload).encode("utf-8") if payload is not None else b""
    messages = []
    body_sent = False

    async def receive():
        nonlocal body_sent
        if body_sent:
            return {"type": "http.disconnect"}
        body_sent = True
        return {"type": "http.request", "body": body, "more_body": False}

    async def send(message):
        messages.append(message)

    headers = [
        (b"host", b"testserver"),
        (b"content-type", b"application/json"),
        (b"content-length", str(len(body)).encode("ascii")),
    ]
    if origin is not None:
        headers.extend(
            [
                (b"origin", origin.encode("ascii")),
                (b"access-control-request-method", b"POST"),
                (b"access-control-request-headers", b"content-type"),
            ]
        )
    scope = {
        "type": "http",
        "asgi": {"version": "3.0", "spec_version": "2.3"},
        "http_version": "1.1",
        "method": method,
        "scheme": "http",
        "path": path,
        "raw_path": path.encode("ascii"),
        "query_string": b"",
        "root_path": "",
        "headers": headers,
        "client": ("testclient", 50000),
        "server": ("testserver", 80),
    }

    await app(scope, receive, send)
    start = next(message for message in messages if message["type"] == "http.response.start")
    response_body = b"".join(
        message.get("body", b"")
        for message in messages
        if message["type"] == "http.response.body"
    )
    if not response_body:
        return start["status"], None
    try:
        return start["status"], json.loads(response_body)
    except json.JSONDecodeError:
        return start["status"], response_body.decode("utf-8")


def request(method: str, path: str, payload: dict | None = None):
    return asyncio.run(_asgi_request(method, path, payload))


def preflight_request(method: str, path: str, origin: str):
    return asyncio.run(_asgi_request(method, path, origin=origin))


class ApiTests(unittest.TestCase):
    def setUp(self) -> None:
        self.observations = [
            [80 + row, 97 + row, 120 + row, 85 + row, 16 + row]
            for row in range(12)
        ]
        self.sequence_payload = {
            "feature_order": ["HR", "O2Sat", "SBP", "MAP", "Resp"],
            "observations": self.observations,
        }
        self.scaler = Mock()
        self.scaler.transform.side_effect = lambda values: values
        self.federated_model = Mock()
        self.baseline_model = Mock()
        self.federated_model.predict.return_value = np.array([[0.7]])
        self.baseline_model.predict.return_value = np.array([[0.1]])
        self.registry = SimpleNamespace(
            primary_model=self.federated_model,
            baseline_model=self.baseline_model,
            scaler=self.scaler,
            primary_input_shape=(None, 12, 5),
            baseline_input_shape=(None, 12, 5),
            primary_parameter_count=1553,
            baseline_parameter_count=1553,
        )
        app.state.model_registry = self.registry

    def test_health_endpoint(self) -> None:
        status, response = request("GET", "/health")

        self.assertEqual(status, 200)
        self.assertEqual(
            response,
            {
                "status": "healthy",
                "api_ready": True,
                "models_loaded": True,
                "federated_model_loaded": True,
                "baseline_model_loaded": True,
                "available_models": ["federated", "baseline"],
            },
        )

    def test_vite_origin_cors_preflight(self) -> None:
        status, _ = preflight_request(
            "OPTIONS",
            "/api/v1/predict",
            "http://localhost:5173",
        )

        self.assertEqual(status, 200)

    def test_models_endpoint_returns_registry_metadata(self) -> None:
        status, response = request("GET", "/api/v1/models")

        self.assertEqual(status, 200)
        self.assertEqual(len(response["models"]), 2)
        federated, baseline = response["models"]
        self.assertEqual(federated["model_identifier"], "federated")
        self.assertEqual(federated["display_name"], "Federated Compact Inference Model")
        self.assertEqual(federated["model_type"], "compact_inference")
        self.assertEqual(federated["input_shape"], [None, 12, 5])
        self.assertEqual(federated["parameter_count"], 1553)
        self.assertTrue(federated["is_default"])
        self.assertEqual(baseline["model_identifier"], "baseline")
        self.assertEqual(
            baseline["display_name"],
            "Independent Baseline Inference Model",
        )
        self.assertEqual(baseline["model_type"], "compact_inference")
        self.assertEqual(baseline["input_shape"], [None, 12, 5])
        self.assertEqual(baseline["parameter_count"], 1553)
        self.assertFalse(baseline["is_default"])

    def test_successful_federated_prediction(self) -> None:
        status, response = request(
            "POST",
            "/api/v1/predict",
            self.sequence_payload,
        )

        self.assertEqual(status, 200)
        self.assertEqual(response["model_name"], "federated_distilled_student_alpha90.keras")
        self.assertEqual(response["predicted_probability"], 0.7)
        self.assertEqual(response["risk_threshold"], 0.15)
        self.assertTrue(response["risk_flag"])
        self.assertEqual(response["sequence_length"], 12)
        self.assertEqual(
            response["feature_order"],
            ["HR", "O2Sat", "SBP", "MAP", "Resp"],
        )
        self.federated_model.predict.assert_called_once()
        self.baseline_model.predict.assert_not_called()

    def test_successful_baseline_prediction(self) -> None:
        payload = {**self.sequence_payload, "model_selection": "baseline"}

        status, response = request("POST", "/api/v1/predict", payload)

        self.assertEqual(status, 200)
        self.assertEqual(response["model_name"], "federated_supervised_control.keras")
        self.assertEqual(response["predicted_probability"], 0.1)
        self.assertEqual(response["risk_threshold"], 0.15)
        self.assertFalse(response["risk_flag"])
        self.baseline_model.predict.assert_called_once()
        self.federated_model.predict.assert_not_called()

    def test_model_selection_defaults_to_federated(self) -> None:
        status, response = request(
            "POST",
            "/api/v1/predict",
            self.sequence_payload,
        )

        self.assertEqual(status, 200)
        self.assertEqual(response["model_name"], "federated_distilled_student_alpha90.keras")
        self.federated_model.predict.assert_called_once()

    def test_wrong_sequence_length_returns_validation_error(self) -> None:
        payload = {
            **self.sequence_payload,
            "observations": self.observations[:11],
        }

        status, response = request("POST", "/api/v1/predict", payload)

        self.assertEqual(status, 422)
        self.assertIn("detail", response)
        self.assertNotIn("input", json.dumps(response).lower())
        self.federated_model.predict.assert_not_called()

    def test_wrong_feature_count_returns_validation_error(self) -> None:
        for invalid_row in (
            self.observations[0][:4],
            self.observations[0] + [99],
        ):
            with self.subTest(feature_count=len(invalid_row)):
                observations = [row[:] for row in self.observations]
                observations[0] = invalid_row
                payload = {**self.sequence_payload, "observations": observations}

                status, response = request("POST", "/api/v1/predict", payload)

                self.assertEqual(status, 422)
                self.assertIn("detail", response)
        self.federated_model.predict.assert_not_called()

    def test_nan_and_infinite_values_return_validation_errors(self) -> None:
        for invalid_value in (float("nan"), float("inf"), float("-inf")):
            with self.subTest(value=invalid_value):
                observations = [row[:] for row in self.observations]
                observations[0][0] = invalid_value
                payload = {**self.sequence_payload, "observations": observations}

                status, response = request("POST", "/api/v1/predict", payload)

                self.assertEqual(status, 422)
                self.assertIn("detail", response)
        self.federated_model.predict.assert_not_called()

    def test_invalid_model_selection_returns_validation_error(self) -> None:
        payload = {**self.sequence_payload, "model_selection": "other"}

        status, response = request("POST", "/api/v1/predict", payload)

        self.assertEqual(status, 422)
        self.assertIn("detail", response)
        self.federated_model.predict.assert_not_called()
        self.baseline_model.predict.assert_not_called()

    def test_unavailable_registry_returns_503(self) -> None:
        app.state.model_registry = None

        status, response = request("GET", "/health")

        self.assertEqual(status, 503)
        self.assertEqual(response["status"], "unhealthy")
        self.assertTrue(response["api_ready"])
        self.assertFalse(response["models_loaded"])
        self.assertFalse(response["federated_model_loaded"])
        self.assertFalse(response["baseline_model_loaded"])
        self.assertEqual(response["available_models"], [])

    def test_model_and_prediction_endpoints_return_503_without_registry(self) -> None:
        app.state.model_registry = None

        model_status, model_response = request("GET", "/api/v1/models")
        prediction_status, prediction_response = request(
            "POST",
            "/api/v1/predict",
            self.sequence_payload,
        )

        self.assertEqual(model_status, 503)
        self.assertEqual(prediction_status, 503)
        self.assertEqual(model_response["detail"], "Model registry is unavailable.")
        self.assertEqual(prediction_response["detail"], "Model registry is unavailable.")


if __name__ == "__main__":
    unittest.main()
