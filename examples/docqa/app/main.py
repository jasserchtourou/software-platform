from fastapi import FastAPI

from app.api.documents import router as documents_router
from app.db import Base, engine

Base.metadata.create_all(engine)  # demo only; real projects use Alembic migrations

app = FastAPI(title="DocQA")
app.include_router(documents_router)
