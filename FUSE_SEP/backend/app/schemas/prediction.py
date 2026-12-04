from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.sequence import FeatureOrder, SEQUENCE_LENGTH


ModelSelection = Literal["federated", "baseline"]
ModelName = Literal[
    "federated_distilled_student_alpha90.keras",
    "federated_supervised_control.keras",
]


class PredictionResult(BaseModel):
    model_config = ConfigDict(extra="forbid")

    predicted_probability: float = Field(ge=0.0, le=1.0, allow_inf_nan=False)
    risk_threshold: float = Field(ge=0.0, le=1.0, allow_inf_nan=False)
    risk_flag: bool
    model_name: ModelName
    sequence_length: Literal[SEQUENCE_LENGTH]
    feature_order: FeatureOrder
