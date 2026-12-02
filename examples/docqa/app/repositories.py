from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Document


class DocumentRepository:
    """The ONLY place that talks SQL about documents."""

    def __init__(self, db: Session):
        self.db = db

    def add(self, doc: Document) -> Document:
        self.db.add(doc)
        self.db.commit()
        self.db.refresh(doc)  # load id, created_at from the DB
        return doc

    def get_for_tenant(self, doc_id: int, tenant_id: int) -> Document | None:
        stmt = select(Document).where(Document.id == doc_id, Document.tenant_id == tenant_id)
        return self.db.scalar(stmt)
