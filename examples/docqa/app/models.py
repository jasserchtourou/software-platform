from datetime import datetime

from sqlalchemy import String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class Document(Base):
    __tablename__ = "documents"  # class = table

    id: Mapped[int] = mapped_column(primary_key=True)  # attribute = column
    tenant_id: Mapped[int] = mapped_column(index=True)  # which law firm owns it
    title: Mapped[str] = mapped_column(String(200))
    status: Mapped[str] = mapped_column(String(20), default="queued")
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
