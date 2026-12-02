# DocQA: the example app from Modules 0–2

Every code snippet in the Module 0, 1 and 2 lessons comes from this folder, and it's tested.

```bash
cd examples/docqa
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
pytest -q                      # 8 tests should pass
uvicorn app.main:app --reload  # then open http://127.0.0.1:8000/docs
```

| File | What lives there |
|---|---|
| `app/main.py` | Creates the FastAPI app and plugs in the routers |
| `app/db.py` | Database connection, `Base`, `get_db()` |
| `app/models.py` | SQLAlchemy classes = database **tables** |
| `app/schemas.py` | Pydantic classes = **JSON** in/out of the API |
| `app/repositories.py` | Classes that run **SQL queries** |
| `app/services.py` | Classes with **business rules** (no HTTP, no SQL) |
| `app/api/documents.py` | **Routes**: URL + method → function |
| `app/ask.py` | Module 1: `Protocol` interfaces + a use case you can test with fakes |
| `app/auth.py` | Module 2: JWT → `CurrentUser` dependency |
| `app/jobs.py` | Module 2: 202 Accepted + background task |
| `app/stream.py` | Module 2: streaming LLM tokens with Server-Sent Events |

Exercise: add `GET /documents` (list the current tenant's documents), going through all the layers, with a test.
