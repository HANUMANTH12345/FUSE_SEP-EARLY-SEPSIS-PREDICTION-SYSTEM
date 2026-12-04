from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse

from app.schemas.api import HealthResponse, ModelMetadata, ModelsResponse, PredictionRequest
from app.schemas.prediction import PredictionResult
from app.schemas.sequence import SequenceInput
from app.services.model_loader import ModelRegistry
from app.services.prediction import predict_sequence


router = APIRouter()


def _get_model_registry(request: Request) -> ModelRegistry:
    registry = getattr(request.app.state, "model_registry", None)
    if registry is None:
        raise HTTPException(
            status_code=503,
            detail="Model registry is unavailable.",
        )
    return registry


@router.get("/health", response_model=HealthResponse)
def health(request: Request) -> HealthResponse | JSONResponse:
    registry = getattr(request.app.state, "model_registry", None)
    if registry is None:
        response = HealthResponse(
            status="unhealthy",
            api_ready=True,
            models_loaded=False,
            federated_model_loaded=False,
            baseline_model_loaded=False,
            available_models=[],
        )
        return JSONResponse(
            status_code=503,
            content=response.model_dump(mode="json"),
        )
    return HealthResponse(
        status="healthy",
        api_ready=True,
        models_loaded=True,
        federated_model_loaded=True,
        baseline_model_loaded=True,
        available_models=["federated", "baseline"],
    )


@router.get("/api/v1/models", response_model=ModelsResponse)
def list_models(request: Request) -> ModelsResponse:
    registry = _get_model_registry(request)
    return ModelsResponse(
        models=[
            ModelMetadata(
                model_identifier="federated",
                display_name="Federated Compact Inference Model",
                model_type="compact_inference",
                input_shape=registry.primary_input_shape,
                parameter_count=registry.primary_parameter_count,
                is_default=True,
            ),
            ModelMetadata(
                model_identifier="baseline",
                display_name="Independent Baseline Inference Model",
                model_type="compact_inference",
                input_shape=registry.baseline_input_shape,
                parameter_count=registry.baseline_parameter_count,
                is_default=False,
            ),
        ]
    )


@router.post("/api/v1/predict", response_model=PredictionResult)
def predict(payload: PredictionRequest, request: Request) -> PredictionResult:
    registry = _get_model_registry(request)
    sequence = SequenceInput(
        feature_order=payload.feature_order,
        observations=payload.observations,
    )
    try:
        return predict_sequence(
            sequence=sequence,
            model_registry=registry,
            model_selection=payload.model_selection,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=502,
            detail="The selected model returned an invalid prediction output.",
        ) from error
