from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


VisualEffectType = Literal[
    "none",
    "flame",
    "bubbles",
    "explosion",
    "color_change",
    "smoke",
    "precipitate",
]

IntensityType = Literal["low", "medium", "high"]
HazardLevelType = Literal["low", "medium", "high"]
SourceType = Literal["ai_agent", "cached", "fallback"]


class StudentContext(BaseModel):
    model_config = ConfigDict(extra="ignore")

    name: str | None = None
    level: str | None = None
    language: str = "so"

    @field_validator("level", mode="before")
    @classmethod
    def _coerce_level(cls, value: object) -> str | None:
        if value is None or value == "":
            return None
        return str(value)


class SourceTubeSpec(BaseModel):
    id: str = Field(min_length=1)
    label: str = Field(min_length=1)
    formula: str = ""
    color: str = "#38bdf8"
    fill_level: int = Field(default=75, ge=0, le=100)
    tilt_deg: int = Field(default=46, ge=0, le=90)
    pour_delay_ms: int = Field(default=0, ge=0)
    pour_duration_ms: int = Field(default=1250, ge=100)


class ResultTubeSpec(BaseModel):
    id: str = "tube_result"
    label: str = "Result Tube"
    base_color: str = "#38bdf8"
    final_color: str = "#22d3ee"
    fill_level: int = Field(default=88, ge=0, le=100)


class AutoLabPlan(BaseModel):
    reaction_name: str = Field(min_length=1)
    balanced_equation: str = Field(min_length=1)

    # Empty list is valid for unsupported reactions.
    source_tubes: list[SourceTubeSpec] = Field(
        default_factory=list
    )

    result_tube: ResultTubeSpec
    visual_effect: VisualEffectType = "none"
    intensity: IntensityType = "low"
    hazard_level: HazardLevelType = "low"
    safety_warning: str | None = None
    narration: str = ""


class ReactionResult(BaseModel):
    source: SourceType = "ai_agent"
    prompt: str
    temperature_c: float = 25.0
    reaction_name: str
    equation: str
    visual_effect: VisualEffectType = "none"
    intensity: IntensityType = "low"
    hazard_level: HazardLevelType = "low"
    safety_warning: str | None = None
    steps: list[str] = Field(default_factory=list)
    student_feedback: str = ""
    tools_used: list[str] = Field(default_factory=list)
    auto_plan: AutoLabPlan

    @field_validator("steps", mode="before")
    @classmethod
    def _clean_steps(cls, value: object) -> list[str]:
        if not isinstance(value, list):
            return []

        return [
            str(step).strip()
            for step in value
            if str(step).strip()
        ]


OPENROUTER_RESPONSE_SCHEMA: dict[str, object] = {
    "type": "json_schema",
    "json_schema": {
        "name": "labsphere_reaction_plan",
        "strict": True,
        "schema": {
            "type": "object",
            "additionalProperties": False,
            "required": [
                "reaction_name",
                "equation",
                "visual_effect",
                "intensity",
                "hazard_level",
                "safety_warning",
                "steps",
                "narration",
                "student_feedback",
                "source_tubes",
                "result_tube",
            ],
            "properties": {
                "reaction_name": {"type": "string"},
                "equation": {"type": "string"},
                "visual_effect": {
                    "type": "string",
                    "enum": [
                        "none",
                        "flame",
                        "bubbles",
                        "explosion",
                        "color_change",
                        "smoke",
                        "precipitate",
                    ],
                },
                "intensity": {
                    "type": "string",
                    "enum": ["low", "medium", "high"],
                },
                "hazard_level": {
                    "type": "string",
                    "enum": ["low", "medium", "high"],
                },
                "safety_warning": {
                    "type": ["string", "null"],
                },
                "steps": {
                    "type": "array",
                    "items": {"type": "string"},
                },
                "narration": {"type": "string"},
                "student_feedback": {"type": "string"},
                "source_tubes": {
                    "type": "array",
                    "minItems": 1,
                    "items": {
                        "type": "object",
                        "additionalProperties": False,
                        "required": [
                            "id",
                            "label",
                            "formula",
                            "color",
                            "fill_level",
                            "tilt_deg",
                            "pour_delay_ms",
                            "pour_duration_ms",
                        ],
                        "properties": {
                            "id": {"type": "string"},
                            "label": {"type": "string"},
                            "formula": {"type": "string"},
                            "color": {"type": "string"},
                            "fill_level": {
                                "type": "integer",
                                "minimum": 0,
                                "maximum": 100,
                            },
                            "tilt_deg": {
                                "type": "integer",
                                "minimum": 0,
                                "maximum": 90,
                            },
                            "pour_delay_ms": {
                                "type": "integer",
                                "minimum": 0,
                            },
                            "pour_duration_ms": {
                                "type": "integer",
                                "minimum": 100,
                            },
                        },
                    },
                },
                "result_tube": {
                    "type": "object",
                    "additionalProperties": False,
                    "required": [
                        "id",
                        "label",
                        "base_color",
                        "final_color",
                        "fill_level",
                    ],
                    "properties": {
                        "id": {"type": "string"},
                        "label": {"type": "string"},
                        "base_color": {"type": "string"},
                        "final_color": {"type": "string"},
                        "fill_level": {
                            "type": "integer",
                            "minimum": 0,
                            "maximum": 100,
                        },
                    },
                },
            },
        },
    },
}


class TutorMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")

    role: str = "user"
    content: str = ""


class ReactRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    prompt: str = Field(min_length=1)
    student: StudentContext | None = None
    temperature_c: float = 25.0
    tubes: dict[str, Any] | None = None

    @field_validator("temperature_c", mode="before")
    @classmethod
    def _default_temp(cls, value: object) -> float:
        if value is None or value == "":
            return 25.0
        return float(value)

    @field_validator("tubes", mode="before")
    @classmethod
    def _normalize_tubes(
        cls,
        value: object,
    ) -> dict[str, Any] | None:
        if value is None or isinstance(value, dict):
            return value
        return None


class TutorRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    message: str | None = None
    messages: list[TutorMessage] = Field(default_factory=list)
    context: dict[str, Any] | None = None
    student: StudentContext | None = None
    language: str = "so"