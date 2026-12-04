from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


FEATURE_ORDER = ("HR", "O2Sat", "SBP", "MAP", "Resp")
SEQUENCE_LENGTH = 12

FeatureOrder = tuple[
    Literal["HR"],
    Literal["O2Sat"],
    Literal["SBP"],
    Literal["MAP"],
    Literal["Resp"],
]
FiniteNumber = Annotated[float, Field(strict=True, allow_inf_nan=False)]
Observation = tuple[
    FiniteNumber,
    FiniteNumber,
    FiniteNumber,
    FiniteNumber,
    FiniteNumber,
]


class SequenceInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    feature_order: FeatureOrder
    observations: tuple[Observation, ...] = Field(
        min_length=SEQUENCE_LENGTH,
        max_length=SEQUENCE_LENGTH,
    )

    @model_validator(mode="after")
    def validate_feature_order(self) -> "SequenceInput":
        if self.feature_order != FEATURE_ORDER:
            raise ValueError(
                f"feature_order must be exactly {list(FEATURE_ORDER)} in that order."
            )
        return self
