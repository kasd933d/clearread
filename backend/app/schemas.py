import json
from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator

from .models import Document


class SimplifyRequest(BaseModel):
    text: str = Field(min_length=1, max_length=6000)
    level: Literal["easy", "simple", "standard"] = "simple"

    @field_validator("text")
    @classmethod
    def text_not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("text must not be blank")
        return value


class GlossaryItem(BaseModel):
    term: str
    definition: str


class DocumentResponse(BaseModel):
    id: int
    original_text: str
    simplified_text: str
    level: str
    summary: list[str]
    glossary: list[GlossaryItem]
    reading_time_sec: int
    demo_mode: bool
    created_at: datetime

    @field_serializer("created_at")
    def serialize_created_at(self, value: datetime) -> str:
        return value.replace(tzinfo=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


class DocumentPreview(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    preview: str
    level: str
    created_at: datetime

    @field_serializer("created_at")
    def serialize_created_at(self, value: datetime) -> str:
        return value.replace(tzinfo=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def to_response(document: Document) -> DocumentResponse:
    return DocumentResponse(
        id=document.id,
        original_text=document.original_text,
        simplified_text=document.simplified_text,
        level=document.level,
        summary=json.loads(document.summary),
        glossary=json.loads(document.glossary),
        reading_time_sec=document.reading_time_sec,
        demo_mode=document.demo_mode,
        created_at=document.created_at,
    )


def to_preview(document: Document) -> DocumentPreview:
    return DocumentPreview(
        id=document.id,
        preview=document.original_text[:80],
        level=document.level,
        created_at=document.created_at,
    )
