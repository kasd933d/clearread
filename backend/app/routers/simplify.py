import json

from fastapi import APIRouter, Depends
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from .. import config
from ..database import get_db
from ..models import Document
from ..schemas import DocumentResponse, SimplifyRequest, to_response
from ..services.fallback import fallback_result
from ..services.gemini import simplify_with_gemini

router = APIRouter(prefix="/api", tags=["simplify"])

MAX_DOCUMENTS = 10
WORDS_PER_MINUTE = 150


def estimate_reading_time_sec(text: str) -> int:
    return max(1, round(len(text.split()) / WORDS_PER_MINUTE * 60))


def prune_old_documents(db: Session) -> None:
    stale_ids = db.scalars(select(Document.id).order_by(Document.id.desc()).offset(MAX_DOCUMENTS)).all()
    if stale_ids:
        db.execute(delete(Document).where(Document.id.in_(stale_ids)))


@router.post("/simplify", response_model=DocumentResponse)
def simplify(request: SimplifyRequest, db: Session = Depends(get_db)):
    content = None
    if config.GEMINI_API_KEY:
        try:
            content = simplify_with_gemini(request.text, request.level)
        except Exception:
            content = None
    demo_mode = content is None
    if demo_mode:
        content = fallback_result(request.text)

    document = Document(
        original_text=request.text,
        simplified_text=content["simplified_text"],
        level=request.level,
        summary=json.dumps(content["summary"], ensure_ascii=False),
        glossary=json.dumps(content["glossary"], ensure_ascii=False),
        reading_time_sec=estimate_reading_time_sec(content["simplified_text"]),
        demo_mode=demo_mode,
    )
    db.add(document)
    db.flush()
    prune_old_documents(db)
    db.commit()
    db.refresh(document)
    return to_response(document)
