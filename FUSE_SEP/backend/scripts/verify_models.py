import sys
from pathlib import Path


BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from app.services.model_loader import (  # noqa: E402
    BASELINE_MODEL_PATH,
    PRIMARY_MODEL_PATH,
    load_model_registry,
)


def main() -> int:
    try:
        registry = load_model_registry()
    except Exception as error:
        print(f"Model verification failed: {error}", file=sys.stderr)
        return 1

    print(f"Primary model: {PRIMARY_MODEL_PATH.name}")
    print(f"Primary input shape: {registry.primary_input_shape}")
    print(f"Primary parameter count: {registry.primary_parameter_count}")
    print(f"Baseline model: {BASELINE_MODEL_PATH.name}")
    print(f"Baseline input shape: {registry.baseline_input_shape}")
    print(f"Baseline parameter count: {registry.baseline_parameter_count}")
    print(
        "Scaler type: "
        f"{type(registry.scaler).__module__}.{type(registry.scaler).__name__}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
