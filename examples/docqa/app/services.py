from app.models import Document
from app.repositories import DocumentRepository


class DocumentNotFound(Exception):
    pass


class DocumentService:
    """Business rules. Knows nothing about HTTP or SQL."""

    def __init__(self, repo: DocumentRepository):
        self.repo = repo

    def create(self, tenant_id: int, title: str) -> Document:
        doc = Document(tenant_id=tenant_id, title=title.strip())
        return self.repo.add(doc)

    def get(self, tenant_id: int, doc_id: int) -> Document:
        doc = self.repo.get_for_tenant(doc_id, tenant_id)
        if doc is None:
            raise DocumentNotFound(doc_id)
        return doc
