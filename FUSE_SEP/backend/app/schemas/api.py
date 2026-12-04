from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.prediction import ModelSelection
from app.schemas.sequence import SequenceInput


class HealthResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Literal["healthy", "unhealthy"]
    api_ready: bool
    models_loaded: bool
    federated_model_loaded: bool
    baseline_model_loaded: bool
    available_models: list[ModelSelection]


class ModelMetadata(BaseModel):
    model_config = ConfigDict(extra="forbid")

    model_identifier: ModelSelection
    display_name: str
    model_type: Literal["compact_inference"]
    input_shape: tuple[int | None, ...]
    parameter_count: int = Field(ge=0)
    is_default: bool


class ModelsResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    models: list[ModelMetadata]


class PredictionRequest(SequenceInput):
    model_selection: ModelSelection = "federated"
