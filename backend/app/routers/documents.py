from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Document
from ..schemas import DocumentPreview, DocumentResponse, to_preview, to_response
from .simplify import MAX_DOCUMENTS

router = APIRouter(prefix="/api/documents", tags=["documents"])


@router.get("", response_model=list[DocumentPreview])
def list_documents(db: Session = Depends(get_db)):
    documents = db.scalars(select(Document).order_by(Document.id.desc()).limit(MAX_DOCUMENTS)).all()
    return [to_preview(document) for document in documents]


@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(document_id: int, db: Session = Depends(get_db)):
    document = db.get(Document, document_id)
    if document is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
    return to_response(document)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(document_id: int, db: Session = Depends(get_db)):
    document = db.get(Document, document_id)
    if document is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
    db.delete(document)
    db.commit()
