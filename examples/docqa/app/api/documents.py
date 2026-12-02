from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.repositories import DocumentRepository
from app.schemas import DocumentCreate, DocumentOut
from app.services import DocumentNotFound, DocumentService

router = APIRouter(prefix="/documents", tags=["documents"])


def get_service(db: Session = Depends(get_db)) -> DocumentService:
    return DocumentService(DocumentRepository(db))


def get_tenant_id() -> int:
    return 1  # simplified for now; Module 2 reads it from the login token (JWT)


@router.post("", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
def create_document(
    body: DocumentCreate,
    tenant_id: int = Depends(get_tenant_id),
    service: DocumentService = Depends(get_service),
):
    return service.create(tenant_id, body.title)


@router.get("/{document_id}", response_model=DocumentOut)
def get_document(
    document_id: int,
    tenant_id: int = Depends(get_tenant_id),
    service: DocumentService = Depends(get_service),
):
    try:
        return service.get(tenant_id, document_id)
    except DocumentNotFound:
        raise HTTPException(status_code=404, detail="Document not found")
