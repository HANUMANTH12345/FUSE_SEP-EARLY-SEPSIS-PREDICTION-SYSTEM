import sys
from pathlib import Path

import joblib
import numpy as np
import tensorflow as tf

from app.schemas.sequence import FEATURE_ORDER as BACKEND_FEATURE_ORDER
from app.schemas.sequence import SEQUENCE_LENGTH as BACKEND_SEQUENCE_LENGTH


BACKEND_DIR = Path(__file__).resolve().parent
ARTIFACTS_DIR = BACKEND_DIR / "artifacts"
FEATURES = ["HR", "O2Sat", "SBP", "MAP", "Resp"]
SEQUENCE_LENGTH = 12
EXPECTED_FEATURE_COUNT = 5
EXPECTED_INPUT_SHAPE = (None, SEQUENCE_LENGTH, EXPECTED_FEATURE_COUNT)
MODEL_PATHS = {
    "federated distilled student": ARTIFACTS_DIR
    / "federated_distilled_student_alpha90.keras",
    "federated supervised control": ARTIFACTS_DIR / "federated_supervised_control.keras",
}

results = []


def report(name, passed, details=""):
    status = "PASS" if passed else "FAIL"
    print(f"{status}: {name}" + (f" - {details}" if details else ""))
    results.append(passed)


def format_shape(shape):
    if isinstance(shape, list):
        return [format_shape(item) for item in shape]
    if isinstance(shape, tuple):
        return tuple(shape)
    return shape


def main():
    print(f"Expected features: {FEATURES}")
    print(f"Expected sequence length: {SEQUENCE_LENGTH}")
    report(
        f"expected feature count is {EXPECTED_FEATURE_COUNT}",
        len(FEATURES) == EXPECTED_FEATURE_COUNT,
        f"got {len(FEATURES)}",
    )
    report(
        "backend feature order matches verified constants",
        list(BACKEND_FEATURE_ORDER) == FEATURES,
        f"backend has {list(BACKEND_FEATURE_ORDER)}",
    )
    report(
        f"sequence length is {SEQUENCE_LENGTH}",
        SEQUENCE_LENGTH == 12 and BACKEND_SEQUENCE_LENGTH == SEQUENCE_LENGTH,
        f"backend has {BACKEND_SEQUENCE_LENGTH}",
    )

    models = {}
    for name, path in MODEL_PATHS.items():
        try:
            model = tf.keras.models.load_model(path, compile=False)
            models[name] = model
            print(f"\n{name}:")
            print(f"  input shape: {format_shape(model.input_shape)}")
            print(f"  output shape: {format_shape(model.output_shape)}")
            print(f"  parameter count: {model.count_params()}")
            report(f"{name} loads without compilation", True)
        except Exception as error:
            report(f"{name} loads without compilation", False, str(error))

    for name, model in models.items():
        input_shape = format_shape(model.input_shape)
        report(
            f"{name} input shape is {EXPECTED_INPUT_SHAPE}",
            input_shape == EXPECTED_INPUT_SHAPE,
            f"got {input_shape}",
        )

    scaler = None
    scaler_path = ARTIFACTS_DIR / "scaler.pkl"
    try:
        scaler = joblib.load(scaler_path)
        feature_count = getattr(scaler, "n_features_in_", None)
        if feature_count is None and hasattr(scaler, "mean_"):
            feature_count = len(scaler.mean_)
        print("\nscaler:")
        print(f"  type: {type(scaler).__module__}.{type(scaler).__name__}")
        print(f"  feature count: {feature_count}")
        print(f"  mean: {getattr(scaler, 'mean_', 'not available')}")
        print(f"  scale: {getattr(scaler, 'scale_', 'not available')}")
        report("scaler loads with joblib", True)
        report(
            "scaler feature count is 5",
            feature_count == EXPECTED_FEATURE_COUNT,
            f"got {feature_count}",
        )
    except Exception as error:
        report("scaler loads with joblib", False, str(error))
        report("scaler feature count is 5", False, "scaler could not be loaded")

    dummy_input = np.zeros(
        (1, SEQUENCE_LENGTH, EXPECTED_FEATURE_COUNT),
        dtype=np.float32,
    )
    for name, model in models.items():
        try:
            prediction = np.asarray(model.predict(dummy_input, verbose=0))
            print(f"\n{name} test prediction: {prediction}")
            valid = (
                np.issubdtype(prediction.dtype, np.number)
                and np.isfinite(prediction).all()
                and ((prediction >= 0.0) & (prediction <= 1.0)).all()
            )
            report(
                f"{name} prediction is finite and between 0 and 1",
                bool(valid),
                f"prediction shape {prediction.shape}",
            )
        except Exception as error:
            report(
                f"{name} prediction is finite and between 0 and 1",
                False,
                str(error),
            )

    print(
        f"\nResult: {'PASS' if all(results) else 'FAIL'} "
        f"({sum(results)}/{len(results)} checks passed)"
    )
    return 0 if all(results) else 1


if __name__ == "__main__":
    sys.exit(main())
