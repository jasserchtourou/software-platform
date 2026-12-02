import type { Step } from "./types";

// All Python in this file is copied from a small FastAPI + SQLAlchemy project
// ("DocQA") that was run and tested (pytest) before being added here.
const py = String.raw;

// ---------- tested source files (shared by several steps) ----------
const MODELS = py`from datetime import datetime

from sqlalchemy import String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class Document(Base):
    __tablename__ = "documents"  # class = table

    id: Mapped[int] = mapped_column(primary_key=True)  # attribute = column
    tenant_id: Mapped[int] = mapped_column(index=True)  # which law firm owns it
    title: Mapped[str] = mapped_column(String(200))
    status: Mapped[str] = mapped_column(String(20), default="queued")
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())`;

const SCHEMAS = py`from pydantic import BaseModel, ConfigDict, Field


class DocumentCreate(BaseModel):
    """What the client SENDS to create a document."""

    title: str = Field(min_length=1, max_length=200)


class DocumentOut(BaseModel):
    """What the API SENDS BACK. Never expose more than needed."""

    model_config = ConfigDict(from_attributes=True)  # can read a SQLAlchemy object

    id: int
    title: str
    status: str`;

const REPO = py`from sqlalchemy import select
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
        return self.db.scalar(stmt)`;

const SERVICE = py`from app.models import Document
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
        return doc`;

const ROUTER = py`from fastapi import APIRouter, Depends, HTTPException, status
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
        raise HTTPException(status_code=404, detail="Document not found")`;

const DB = py`from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

engine = create_engine("sqlite:///./docqa.db")
SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    """Parent class of every database table class."""


def get_db():
    """Open one database session per request, always close it."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()`;

const MAIN = py`from fastapi import FastAPI

from app.api.documents import router as documents_router
from app.db import Base, engine

Base.metadata.create_all(engine)  # demo only; real projects use Alembic migrations

app = FastAPI(title="DocQA")
app.include_router(documents_router)`;

const TREE = py`docqa/
├── app/
│   ├── main.py            # creates the FastAPI app, plugs in the routers
│   ├── db.py              # database connection + get_db()
│   ├── models.py          # SQLAlchemy classes  = database TABLES
│   ├── schemas.py         # Pydantic classes    = JSON IN / OUT of the API
│   ├── repositories.py    # classes that run SQL queries
│   ├── services.py        # classes with business rules
│   └── api/
│       └── documents.py   # routes: URL + HTTP method → function
└── tests/
    └── test_documents.py  # pytest + FastAPI TestClient`;

const ASK = py`from typing import Protocol


class DocumentStore(Protocol):
    def get_text(self, doc_id: int) -> str: ...


class LLMClient(Protocol):
    def complete(self, prompt: str) -> str: ...


class AskQuestion:
    """Use case: answer a question about one contract."""

    def __init__(self, store: DocumentStore, llm: LLMClient):
        self.store = store
        self.llm = llm

    def run(self, doc_id: int, question: str) -> str:
        text = self.store.get_text(doc_id)
        prompt = f"Answer using only this contract:\n{text}\n\nQuestion: {question}"
        return self.llm.complete(prompt)`;

const ASK_TEST = py`from app.ask import AskQuestion


class FakeStore:
    def get_text(self, doc_id: int) -> str:
        return "Notice period: 30 days."


class FakeLLM:
    def __init__(self):
        self.prompts = []

    def complete(self, prompt: str) -> str:
        self.prompts.append(prompt)
        return "30 days"


def test_ask_question_with_fakes():
    llm = FakeLLM()
    answer = AskQuestion(FakeStore(), llm).run(1, "What is the notice period?")
    assert answer == "30 days"
    assert "Notice period: 30 days." in llm.prompts[0]`;

const AUTH = py`import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

SECRET = "change-me"  # in production: loaded from a secret manager, never in code

bearer = HTTPBearer()


class CurrentUser(BaseModel):
    user_id: int
    tenant_id: int


def get_current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)) -> CurrentUser:
    try:
        claims = jwt.decode(creds.credentials, SECRET, algorithms=["HS256"], audience="docqa")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return CurrentUser(user_id=int(claims["sub"]), tenant_id=claims["tenant_id"])`;

const STREAM = py`import asyncio

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

router = APIRouter()


async def fake_llm_tokens(question: str):
    for token in ["The ", "notice ", "period ", "is ", "30 ", "days."]:
        await asyncio.sleep(0.01)  # a real LLM SDK streams tokens like this
        yield token


@router.get("/ask/stream")
async def ask_stream(q: str):
    async def events():
        async for token in fake_llm_tokens(q):
            yield f"data: {token}\n\n"  # one SSE event per token
        yield "data: [DONE]\n\n"

    return StreamingResponse(events(), media_type="text/event-stream")`;

const JOBS = py`from fastapi import APIRouter, BackgroundTasks, status

router = APIRouter()
STATUS: dict[int, str] = {}


def process_document(doc_id: int) -> None:
    # parse → chunk → embed would happen here (slow!)
    STATUS[doc_id] = "done"


@router.post("/documents/{doc_id}/process", status_code=status.HTTP_202_ACCEPTED)
def start_processing(doc_id: int, background: BackgroundTasks):
    STATUS[doc_id] = "queued"
    background.add_task(process_document, doc_id)  # runs AFTER the response is sent
    return {"doc_id": doc_id, "status": "queued"}


@router.get("/documents/{doc_id}/status")
def get_status(doc_id: int):
    return {"doc_id": doc_id, "status": STATUS.get(doc_id, "unknown")}`;

export const FOUNDATIONS: Record<string, Step[]> = {
  // =====================================================================
  // MODULE 0 — Backend in Python, from zero
  // =====================================================================
  m0: [
    {
      kind: "concept",
      title: "What is a backend? (the restaurant)",
      simple:
        "Think of a restaurant.\n• The customer is the CLIENT (a browser, a mobile app, or another program).\n• The waiter is the API: it takes the order and brings back the food.\n• The kitchen is your BACKEND CODE: it prepares the answer.\n• The fridge is the DATABASE: where ingredients (data) are stored.\n\nThe customer never walks into the kitchen. They only talk to the waiter, using the menu (the list of endpoints).\n\nYou already know AI in Python: notebooks and scripts that call a model. A backend is how you put that AI behind a 'waiter', so other people and apps can use it safely, at the same time, all day long.",
      terms: [
        ["Client", "The program that asks: browser, mobile app, another service"],
        ["Server", "The computer/program that answers: your FastAPI app"],
        ["API", "The 'menu': the list of URLs your server accepts and what they return"],
        ["Endpoint", "One item on the menu, e.g. GET /documents/42"],
        ["Database", "Where data is stored permanently (PostgreSQL, SQLite…)"],
      ],
      diagram: `flowchart LR
  c([Client: browser or app]) -->|request| api[FastAPI app = waiter]
  api -->|calls| logic[Your Python code = kitchen]
  logic -->|SQL| db[(Database = fridge)]
  logic -->|HTTPS| llm{{LLM API}}`,
      engineering:
        "A backend is a long-running process (here: uvicorn running a FastAPI app) that listens on a network port. Each incoming HTTP request is handled by a function, often in parallel with other requests. Everything you'll learn later (architecture, databases, queues, deployment) answers one question: how do we keep this process correct, fast and safe when many users and much data hit it at once?",
      takeaway: "Client asks → API receives → your code works → database stores → response goes back.",
    },
    {
      kind: "match",
      id: "m0-e1",
      q: "Match each restaurant role with its backend equivalent.",
      pairs: [
        ["Customer", "Client (browser / app)"],
        ["Waiter", "API (FastAPI routes)"],
        ["Kitchen", "Your business logic (services)"],
        ["Fridge", "Database"],
      ],
      explain: "Keep this picture in mind: almost every backend concept maps onto it.",
    },
    {
      kind: "concept",
      title: "HTTP: a request and a response",
      simple:
        "Every call to a backend is a little letter (the REQUEST) that gets a reply (the RESPONSE).\n\nThe request says:\n• WHAT to do: the method (GET = read, POST = create, PUT/PATCH = change, DELETE = remove)\n• ON WHAT: the path, like /documents/42\n• WITH WHAT: optionally a JSON body\n\nThe response says:\n• HOW IT WENT: a status code (200 OK, 201 Created, 404 Not Found, 422 your data is invalid, 500 server bug)\n• THE RESULT: usually JSON",
      terms: [
        ["HTTP method", "The verb: GET, POST, PUT, PATCH, DELETE"],
        ["Path", "The address of the thing: /documents/42"],
        ["JSON", "Text format for data, like a Python dict: {\"title\": \"NDA\"}"],
        ["Status code", "A number saying how it went (2xx ok, 4xx your fault, 5xx our fault)"],
      ],
      code: [
        {
          file: "What actually travels over the network",
          source: py`POST /documents HTTP/1.1
Content-Type: application/json

{"title": "NDA Acme"}

--- response ---
HTTP/1.1 201 Created
Content-Type: application/json

{"id": 1, "title": "NDA Acme", "status": "queued"}`,
          note: "You'll rarely write this by hand. FastAPI and the client libraries do it, but it's good to know what's underneath.",
        },
      ],
      engineering:
        "HTTP is stateless: each request carries everything the server needs (including who you are, via a token). Status codes matter because clients, proxies and retry logic make decisions on them. For example, a 503 may be retried, but a 422 never should be. 2xx = success, 4xx = the client must change something, 5xx = the server failed.",
    },
    {
      kind: "match",
      id: "m0-e2",
      q: "Match each HTTP method with what it does.",
      pairs: [
        ["GET", "Read data (never changes anything)"],
        ["POST", "Create something new"],
        ["PATCH", "Change part of something"],
        ["DELETE", "Remove something"],
      ],
      explain: "Following these meanings lets any developer guess what your API does.",
    },
    {
      kind: "single",
      id: "m0-e3",
      q: "A client sends {\"title\": \"\"} but the title must have at least 1 character. Which status code does FastAPI return automatically?",
      options: ["200 OK", "404 Not Found", "422 Unprocessable Entity", "500 Internal Server Error"],
      answer: 2,
      explain: "422 = the request was understood, but the data is invalid. FastAPI does this for you thanks to Pydantic (next card). 500 would mean YOUR code crashed.",
    },
    {
      kind: "concept",
      title: "Pydantic classes: the shape of the JSON",
      simple:
        "When JSON comes in, you want to be sure it has the right fields and types. Pydantic lets you describe that shape as a Python class.\n\nFastAPI reads the class, checks every incoming request against it, and automatically answers 422 if something is wrong. You get a normal Python object in your function.\n\nWe usually write TWO classes per thing:\n• DocumentCreate: what the client is allowed to SEND\n• DocumentOut: what we SEND BACK\n\nWhy two? The client must not choose the id or the status, and we must not leak internal fields (like tenant_id) back to them.",
      terms: [
        ["Pydantic", "Library that validates data using Python type hints"],
        ["Schema", "A class describing the shape of data going in or out of the API"],
        ["Validation", "Checking the data is correct before using it"],
      ],
      code: [{ file: "app/schemas.py", source: SCHEMAS, note: "Lives in schemas.py. These classes are about the API's JSON, not about the database." }],
      engineering:
        "Schemas are the API contract. Separating input and output models prevents mass-assignment bugs (the client setting fields it shouldn't) and data leaks (returning internal columns). `from_attributes=True` lets FastAPI convert a SQLAlchemy object into DocumentOut, keeping only the declared fields.",
      takeaway: "schemas.py = the shape of JSON. One class for input, one for output.",
    },
    {
      kind: "codefill",
      id: "m0-e4",
      q: "Complete the Pydantic schema for creating a document.",
      file: "app/schemas.py",
      template: py`from pydantic import {{S1}}, Field


class DocumentCreate({{S1}}):
    title: {{S2}} = Field(min_length={{S3}}, max_length=200)`,
      slots: { S1: "BaseModel", S2: "str", S3: "1" },
      distractors: ["Base", "int", "0"],
      explain: "Pydantic classes inherit from BaseModel. The title is a string, and min_length=1 rejects empty titles with a 422. `Base` is the SQLAlchemy parent class, for database tables, which is a different thing.",
    },
    {
      kind: "concept",
      title: "SQLAlchemy classes: the database tables",
      simple:
        "The database stores data in TABLES (like Excel sheets). SQLAlchemy lets you describe a table as a Python class:\n• the CLASS = a table\n• each ATTRIBUTE = a column\n• each OBJECT you create = a row\n\nThis is called an ORM (Object-Relational Mapper). You work with Python objects, and SQLAlchemy writes the SQL for you.\n\n⚠️ The classic beginner confusion: Document in models.py (a database table) is NOT the same as DocumentOut in schemas.py (JSON for the API). They look similar but have different jobs.",
      terms: [
        ["Table", "A sheet of rows in the database, e.g. documents"],
        ["Row", "One record: one document"],
        ["Column", "One field: title, status…"],
        ["Primary key", "The unique id of each row"],
        ["ORM", "Library that maps Python classes ↔ database tables (SQLAlchemy)"],
        ["Session", "Your open conversation with the database during one request"],
      ],
      code: [
        { file: "app/models.py", source: MODELS, note: "Lives in models.py. tenant_id says which law firm owns the document; we use it for security later." },
        { file: "app/db.py", source: DB, note: "Lives in db.py. get_db() gives each request its own Session and always closes it." },
      ],
      engineering:
        "SQLAlchemy 2.0 uses typed `Mapped[...]` annotations. `index=True` creates a database index so lookups by tenant are fast. In real projects, tables are created and changed with migrations (Alembic), not `create_all`. Keeping ORM models separate from Pydantic schemas lets the database and the API evolve independently.",
      takeaway: "models.py = database tables (SQLAlchemy). schemas.py = API JSON (Pydantic). Different files, different jobs.",
    },
    {
      kind: "match",
      id: "m0-e5",
      q: "Which file does each piece of code belong in?",
      pairs: [
        ["class Document(Base): __tablename__ = \"documents\"", "models.py"],
        ["class DocumentOut(BaseModel): id: int; title: str", "schemas.py"],
        ["select(Document).where(Document.id == doc_id)", "repositories.py"],
        ["@router.get(\"/{document_id}\")", "api/documents.py"],
      ],
      explain: "Tables → models.py, JSON shapes → schemas.py, SQL queries → repositories.py, URLs → the api/ folder.",
    },
    {
      kind: "concept",
      title: "Where each class lives: one request, five files",
      simple:
        "A backend project is split into files so each one has ONE job. When a request arrives, it travels through them like a relay race:\n\n1. api/documents.py (ROUTE): receives the HTTP request; FastAPI validates the JSON with the schema\n2. services.py (SERVICE): applies the business rules (\"clean the title\", \"the doc must belong to your firm\")\n3. repositories.py (REPOSITORY): talks to the database (SQL)\n4. models.py: the table classes the repository reads and writes\n5. Back up the chain → the route returns the object → FastAPI turns it into JSON with DocumentOut\n\nRule of thumb: routes know HTTP, services know the rules, repositories know SQL. Nobody does someone else's job.",
      terms: [
        ["Route", "Function connected to a URL + method"],
        ["Service", "Class with business rules, no HTTP and no SQL inside"],
        ["Repository", "Class that runs the database queries"],
      ],
      code: [{ file: "Project structure", source: TREE }],
      diagram: `flowchart LR
  c([Client]) -->|POST /documents JSON| r[api/documents.py route]
  r -->|validate| s1[schemas.py DocumentCreate]
  r -->|calls| svc[services.py DocumentService]
  svc -->|calls| repo[repositories.py DocumentRepository]
  repo -->|uses| m[models.py Document]
  repo -->|SQL| db[(Database)]`,
      engineering:
        "This is called a layered architecture. The payoff: you can test business rules without HTTP, swap SQLite for PostgreSQL by touching only the repository, and every developer (and AI agent) knows exactly where a change belongs. In a tiny script it's overkill; in a product with many endpoints and people, it keeps the code understandable. Module 1 builds on exactly this.",
      takeaway: "Route (HTTP) → Service (rules) → Repository (SQL) → Database.",
    },
    {
      kind: "order",
      id: "m0-e6",
      q: "Order what happens when a client calls POST /documents.",
      items: [
        "FastAPI receives the HTTP request",
        "The JSON body is validated against DocumentCreate (else 422)",
        "The route function calls DocumentService.create()",
        "The service applies the rules and calls DocumentRepository.add()",
        "The repository inserts the row and commits",
        "The route returns the object; FastAPI sends JSON shaped by DocumentOut with 201",
      ],
      explain: "Validation happens before your code runs, and the output schema filters the response on the way out.",
    },
    {
      kind: "diagram",
      id: "m0-e7",
      q: "Complete the request path with the right files.",
      template: `flowchart LR
  c([Client]) -->|HTTP request| S1["{{S1}}"]
  S1 -->|calls| S2["{{S2}}"]
  S2 -->|calls| S3["{{S3}}"]
  S3 -->|SQL| db[(Database)]`,
      slots: { S1: "api/documents.py (route)", S2: "services.py (service)", S3: "repositories.py (repository)" },
      distractors: ["schemas.py (schema)", "main.py"],
      explain: "Route → service → repository → database. Schemas are used at the edges (validating input, shaping output), not as a step in the chain.",
    },
    {
      kind: "single",
      id: "m0-e8",
      q: "New rule: 'a document title must not start with \"DRAFT\"'. Where do you put this check?",
      options: ["In the route (api/documents.py)", "In the service (services.py)", "In the repository (repositories.py)", "In main.py"],
      answer: 1,
      explain: "It's a business rule, so it goes in the service. That way it applies no matter who calls it (API, background job, tests). A pure format rule like max length can also live in the Pydantic schema.",
    },
    {
      kind: "concept",
      title: "The route and Depends(): FastAPI hands you what you need",
      simple:
        "A route is a normal Python function with a decorator saying which URL it serves.\n\nDepends(...) means: \"FastAPI, before calling my function, please run this other function and give me the result.\" It's how a route gets a database session or a service without creating it itself. In tests, you can swap what Depends returns (for example, pretend to be another law firm).\n\nThis is called dependency injection: things are handed IN to your code instead of created inside it.",
      terms: [
        ["Decorator", "The @router.get(...) line that connects a function to a URL"],
        ["Depends", "FastAPI's way to give your route the objects it needs"],
        ["Dependency injection", "Passing needed objects in from outside instead of creating them inside"],
        ["HTTPException", "Raise it to answer with an error status, e.g. 404"],
      ],
      code: [
        { file: "app/api/documents.py", source: ROUTER, note: "get_service builds Service(Repository(session)). The route only translates: HTTP ↔ service call, and DocumentNotFound → 404." },
        { file: "app/main.py", source: MAIN },
      ],
      engineering:
        "Depends builds a small graph per request: get_db → get_service → your route. Generators with `yield` (get_db) run cleanup after the response, so the session is always closed. `app.dependency_overrides` replaces any dependency in tests; the test suite uses it to prove that firm 2 can't read firm 1's document (it gets a 404).",
      takeaway: "Routes stay thin: receive, call the service, translate errors to status codes.",
    },
    {
      kind: "codefill",
      id: "m0-e9",
      q: "Complete the route that returns one document.",
      file: "app/api/documents.py",
      template: py`@router.{{S1}}("/{document_id}", response_model={{S2}})
def get_document(
    document_id: int,
    tenant_id: int = Depends(get_tenant_id),
    service: DocumentService = {{S3}}(get_service),
):
    try:
        return service.get(tenant_id, document_id)
    except DocumentNotFound:
        raise HTTPException(status_code={{S4}}, detail="Document not found")`,
      slots: { S1: "get", S2: "DocumentOut", S3: "Depends", S4: "404" },
      distractors: ["post", "DocumentCreate", "500"],
      explain: "Reading → GET. The response is shaped by the OUTPUT schema. The service comes from Depends. A missing document is the client's problem (404), not a server crash (500).",
    },
    {
      kind: "single",
      id: "m0-e10",
      q: "Why does the repository filter by BOTH id and tenant_id?",
      code: py`stmt = select(Document).where(Document.id == doc_id, Document.tenant_id == tenant_id)`,
      options: [
        "To make the query faster",
        "So a law firm can never load another firm's document, even if it guesses the id",
        "Because SQLAlchemy requires two conditions",
        "To sort the results",
      ],
      answer: 1,
      explain: "This is the most important security habit in multi-customer apps: always scope queries to the caller's tenant. Module 2 shows the attack it prevents.",
    },
  ],

  // =====================================================================
  // MODULE 1 — Architecture foundations (code-first)
  // =====================================================================
  m1: [
    {
      kind: "concept",
      title: "Step 1: understand what to build (requirements)",
      simple:
        "Before writing code, write down two lists:\n\n• WHAT the system must do (functional requirements):\n  'a lawyer uploads a PDF', 'the answer shows the page it came from'\n\n• HOW WELL it must do it (non-functional requirements):\n  'the answer starts in under 3 seconds', 'data stays in the EU', 'cost under €0.05 per question'\n\nPlus the CONSTRAINTS (facts you can't change): 3 engineers, 8 weeks, we use Python.\n\nWhy it matters: almost any code can 'upload a PDF', but 'answer in 3 seconds for 400 law firms with their data kept separate' changes how you build everything.",
      terms: [
        ["Functional requirement (FR)", "A feature: what the system does"],
        ["Non-functional requirement (NFR)", "A quality with a number: speed, availability, cost, security"],
        ["Constraint", "A fixed fact: team size, deadline, law (GDPR), budget"],
      ],
      engineering:
        "NFRs drive architecture. 'p95 < 3 s' pushes you toward streaming and caching; 'EU only' fixes your cloud region and LLM provider; '3 engineers' rules out operating many services. An NFR without a number ('fast', 'scalable') isn't a requirement yet. Ask until you get one.",
      takeaway: "Features tell you WHAT to code. Numbers (NFRs) and constraints tell you HOW to build it.",
    },
    {
      kind: "multi",
      id: "m1-e1",
      q: "Contract Q&A pilot. Which of these are NON-functional requirements or constraints (not features)?",
      options: [
        "The first answer token appears in under 3 seconds",
        "Lawyers can upload PDF contracts",
        "All data must be stored in the EU (GDPR)",
        "Answers show the source page of each claim",
        "99.5% availability during office hours",
        "Infrastructure budget ≤ €500/month",
      ],
      answers: [0, 2, 4, 5],
      explain: "Uploading and showing sources are features. Speed, location of data, availability and budget are qualities and constraints.",
    },
    {
      kind: "concept",
      title: "One app or many? (monolith vs microservices), shown in folders",
      simple:
        "• MONOLITH: one Python app, deployed as one thing.\n• MODULAR MONOLITH: still one app, but split into clear packages (documents/, chat/, auth/) that only talk to each other through their services, like departments in one company.\n• MICROSERVICES: separate apps (separate repos and servers) that talk over the network (HTTP), like separate companies.\n\nFor a small team, a modular monolith gives you clean code without the pain of running many servers.",
      terms: [
        ["Deploy", "Put a new version of the app on the server"],
        ["Modular monolith", "One app, internally split into packages with clear boundaries"],
        ["Microservice", "A separate small app with its own database, reached over the network"],
      ],
      code: [
        {
          file: "Modular monolith: ONE app, packages per business area",
          source: py`docqa/
└── app/
    ├── main.py
    ├── documents/          # everything about documents
    │   ├── models.py
    │   ├── schemas.py
    │   ├── repository.py
    │   ├── service.py      # ← the ONLY door other packages may use
    │   └── routes.py
    ├── chat/               # questions & answers
    │   ├── service.py      # calls documents.service, never documents' tables
    │   └── ...
    └── auth/`,
        },
        {
          file: "app/chat/service.py: good vs bad boundary",
          source: py`# ✅ GOOD: go through the other module's public service
from app.documents.service import DocumentService

# ❌ BAD: reach into another module's tables directly
from app.documents.models import Document  # chat now breaks whenever documents' tables change`,
          note: "That 'bad' import is what people mean by HIGH COUPLING: a change in one place breaks another.",
        },
      ],
      engineering:
        "Microservices pay off when many teams must deploy independently, when one part must scale very differently (e.g. GPU-heavy ingestion), or for fault isolation. Their cost: network failures, data spread across databases, distributed debugging and much more operations work. If you split along the wrong boundaries, you get a 'distributed monolith': all the costs, none of the benefits. Start modular; extract a service only when a real, measured need appears.",
      takeaway: "Default: modular monolith. Packages talk through services, not through each other's tables.",
    },
    {
      kind: "single",
      id: "m1-e2",
      q: "3 engineers, 8 weeks, 2 pilot customers, the business is still unclear. What do you build?",
      options: ["10 microservices", "A modular monolith (one app, clear packages)", "One giant main.py", "Serverless functions for each endpoint"],
      answer: 1,
      explain: "Fast to build, easy to run, and clean enough to split later when you know where the real boundaries are.",
    },
    {
      kind: "single",
      id: "m1-e3",
      q: "In app/chat/service.py someone wrote this. What's the problem?",
      code: py`from app.documents.models import Document

def find_contract(db, doc_id):
    return db.get(Document, doc_id)`,
      options: [
        "Nothing, it works",
        "chat reaches directly into the documents package's tables: high coupling, and the tenant check in DocumentService is skipped",
        "It should use async",
        "It should be in main.py",
      ],
      answer: 1,
      explain: "Going around the service means duplicated rules and a security hole (no tenant filter). Call DocumentService instead.",
    },
    {
      kind: "concept",
      title: "Program to an interface: Protocol classes and fakes",
      simple:
        "Your 'answer a question' code needs two things: the contract text, and an LLM. If it imports OpenAI or your database directly, then:\n• every test calls the real LLM (slow, costs money, needs an API key)\n• switching to another LLM provider means rewriting the business code\n\nThe fix: describe WHAT you need as a small interface (a Protocol class), and let the caller hand you a real or a fake implementation.\n\nIt's like a power socket: your laptop needs 'something that gives electricity', not specifically one power plant.",
      terms: [
        ["Interface / Protocol", "A class that only lists method names and types: a 'socket shape'"],
        ["Implementation", "A real class that has those methods (e.g. calls OpenAI)"],
        ["Fake", "A tiny test implementation that returns fixed answers"],
        ["Dependency inversion", "Business code depends on the interface, not on the concrete library"],
      ],
      code: [
        { file: "app/ask.py", source: ASK, note: "AskQuestion only knows 'something with get_text()' and 'something with complete()'." },
        { file: "tests/test_ask.py", source: ASK_TEST, note: "No API key, no database, runs in milliseconds. In production you pass a real Postgres store and a real LLM client." },
      ],
      engineering:
        "typing.Protocol gives structural typing: any class with matching methods fits, without inheriting. This is the 'D' of SOLID (Dependency Inversion) and the heart of Hexagonal / Clean Architecture: the use case owns the interfaces (often called PORTS), and infrastructure classes implement them (ADAPTERS). Apply it at real boundaries (database, LLM, external APIs), not to every class. Every extra interface is one more thing to read.",
      takeaway: "Depend on a small interface; inject the real thing in production and a fake in tests.",
    },
    {
      kind: "codefill",
      id: "m1-e4",
      q: "Complete the code so AskQuestion depends on an interface and can be tested with a fake.",
      file: "app/ask.py",
      template: py`from typing import {{S1}}


class LLMClient({{S1}}):
    def complete(self, prompt: str) -> str: ...


class AskQuestion:
    def __init__(self, store: DocumentStore, llm: {{S2}}):
        self.store = store
        self.llm = llm

    def run(self, doc_id: int, question: str) -> str:
        text = self.store.get_text(doc_id)
        return self.llm.{{S3}}(f"Contract:\n{text}\n\nQuestion: {question}")`,
      slots: { S1: "Protocol", S2: "LLMClient", S3: "complete" },
      distractors: ["OpenAI", "BaseModel", "chat.completions.create"],
      explain: "AskQuestion takes 'any LLMClient' and calls the method the interface promises. Typing it as OpenAI or calling chat.completions.create would lock the business logic to one vendor and make tests need a real API key.",
    },
    {
      kind: "diagram",
      id: "m1-e5",
      q: "Complete the picture of who depends on whom.",
      template: `flowchart LR
  r[FastAPI route] -->|calls| S1["{{S1}}"]
  S1 -->|depends on| S2["{{S2}}"]
  S3["{{S3}}"] -.->|implements| S2
  S4["{{S4}}"] -.->|implements| S2`,
      slots: { S1: "AskQuestion (use case)", S2: "LLMClient (Protocol)", S3: "AnthropicLLM (real)", S4: "FakeLLM (tests)" },
      distractors: ["Pydantic schema", "Database table"],
      explain: "The use case only knows the interface. The real and fake classes both 'plug into' it (dashed arrows = implements).",
    },
    {
      kind: "concept",
      title: "Drawing the system: boxes, arrows and the two-way question",
      simple:
        "Architects draw boxes (things that run) and arrows (who calls whom). The most common style is C4: start zoomed out (the whole system and its users), then zoom into the apps, then into their parts.\n\nArrows: draw ONE arrow from the one who asks to the one who answers, and write HOW on it ('SQL', 'HTTPS'). The answer coming back is understood.\n\nYour interview point: yes, data goes both ways (a request goes out, a response comes back), and some interviewers want ⇄ arrows. The trade-off: if every arrow is two-way, you can't see who depends on whom anymore. So:\n• default: one arrow from caller to callee\n• real two-way arrow: when BOTH sides start messages (a WebSocket where the server pushes)\n• in an interview: use their style, and say why\n\nUse the ⇄ switch on the diagrams to practise both.",
      terms: [
        ["C4 model", "A way of drawing architecture at 4 zoom levels (context, containers, components, code)"],
        ["Container (C4)", "Something that runs on its own: web app, API, database, worker"],
        ["Sequence diagram", "A diagram showing messages over time, including the responses"],
      ],
      diagram: `flowchart LR
  lawyer([Lawyer]) -->|HTTPS| web[Web app]
  web -->|REST/JSON| api[FastAPI API]
  api -->|SQL| db[(PostgreSQL)]
  api -->|enqueue job| q[(Queue)]
  worker[Worker] -->|take job| q
  api <-->|pushes answer tokens - WebSocket| web`,
      engineering:
        "Label every arrow with intent and technology. Arrow direction = dependency direction: if the API calls Postgres, the API breaks when Postgres is down. Use sequence diagrams to show requests AND responses explicitly. Dashed arrows in this course mean 'implements' or a failure path, so the ⇄ switch leaves them alone.",
      takeaway: "Arrow = who starts the call + how. Two-way only when both sides start messages, or when your audience asks for it.",
    },
    {
      kind: "single",
      id: "m1-e6",
      q: "You see:  API ──SQL──▶ PostgreSQL.  What does it mean?",
      options: [
        "Data only goes from the API to the database",
        "The API sends queries to PostgreSQL, and the results come back on the same connection",
        "PostgreSQL calls the API",
        "The arrow is wrong; it must be two-way",
      ],
      answer: 1,
      explain: "The arrow shows who starts the conversation; the answer is implied. Drawing it two-way is a valid style, just not required.",
    },
    {
      kind: "diagram",
      id: "m1-e7",
      q: "Complete the container diagram of the contract Q&A pilot.",
      template: `flowchart LR
  user([Lawyer]) -->|HTTPS| S1["{{S1}}"]
  S1 -->|REST/JSON| S2["{{S2}}"]
  S2 -->|SQL| S3[("{{S3}}")]
  S2 -->|enqueue| S4[("{{S4}}")]
  w[Ingestion worker] -->|take job| S4
  w -->|SQL| S3`,
      slots: { S1: "Web app (Next.js)", S2: "API (FastAPI)", S3: "PostgreSQL", S4: "Job queue" },
      distractors: ["Kafka cluster", "Kubernetes"],
      explain: "Lawyer → web app → API → database is the backbone. Slow PDF processing goes through a queue to a worker, so the API stays fast. Kubernetes is where things run, not a box in this diagram.",
    },
    {
      kind: "concept",
      title: "Write down WHY: Architecture Decision Records",
      simple:
        "Six months from now, someone (maybe you, maybe an AI agent) will ask: 'why PostgreSQL and not a vector database?' An ADR is a short markdown file that answers it: the situation, the options, what you chose, and the downsides you accepted.",
      code: [
        {
          file: "docs/adr/002-postgres-pgvector.md",
          source: py`# ADR-002: Use PostgreSQL + pgvector for the pilot

## Status
Accepted

## Context
3 engineers, 8 weeks, < 1M chunks, EU hosting required.

## Options considered
1. PostgreSQL + pgvector: one database to run, joins with tenant data
2. Dedicated vector DB: better at huge scale, but a second system to run and sync

## Decision
Option 1.

## Consequences
+ One database, simple backups, tenant filter in SQL
- Revisit above ~20M chunks or if search latency > 300 ms`,
        },
      ],
      engineering:
        "ADRs are immutable once accepted; when you change your mind you write a new ADR that supersedes the old one. Writing the negative consequences and the 'revisit when' condition is what makes them honest and useful.",
    },
    {
      kind: "order",
      id: "m1-e8",
      q: "Put the ADR sections in order.",
      items: ["Title", "Status", "Context", "Options considered", "Decision", "Consequences"],
      explain: "Context (why we had to decide), options (what we compared), decision, then consequences, including the bad ones.",
    },
  ],

  // =====================================================================
  // MODULE 2 — Backend & API engineering (code-first)
  // =====================================================================
  m2: [
    {
      kind: "concept",
      title: "Designing endpoints: URLs are nouns, methods are verbs",
      simple:
        "Good APIs are predictable. Name the THINGS in the URL and use the HTTP method as the action:\n\n• POST /documents → create a document (201 Created)\n• GET /documents/42 → read document 42 (200, or 404)\n• GET /documents → list documents\n• DELETE /documents/42 → delete it (204 No Content)\n\nNot: POST /createDocument, GET /getDocumentById?id=42",
      terms: [
        ["REST", "A style of API where URLs name resources and methods say what to do"],
        ["Resource", "A thing your API manages: a document, a question, a user"],
        ["Status code", "201 created, 202 accepted for later, 401 not logged in, 403 not allowed, 404 not found, 422 invalid data, 429 too many requests"],
      ],
      code: [{ file: "app/api/documents.py (from Module 0)", source: ROUTER }],
      engineering:
        "Consistent status codes let clients, proxies and retry logic behave correctly. 401 vs 403 is a classic confusion: 401 = we don't know who you are (missing or invalid token), 403 = we know you, but you're not allowed. Use one error format everywhere (FastAPI's default {\"detail\": ...} or RFC 9457 problem+json).",
    },
    {
      kind: "match",
      id: "m2-e1",
      q: "Match each situation with its status code.",
      pairs: [
        ["A document was created", "201"],
        ["Processing will happen later, in the background", "202"],
        ["No token, or an expired one", "401"],
        ["Logged in, but it's another firm's document", "403 or 404"],
        ["The client sent too many requests", "429"],
      ],
      explain: "For another tenant's data, many APIs return 404 instead of 403 so they don't even reveal that the document exists.",
    },
    {
      kind: "concept",
      title: "Who are you? Login tokens (JWT) in FastAPI",
      simple:
        "After logging in, the user gets a TOKEN: like a festival wristband. On every request the client shows it in a header:\n\nAuthorization: Bearer eyJhbGciOi...\n\nThe token is SIGNED with a secret only the server knows, so nobody can fake one or change what's written inside (user id, law firm id, expiry time).\n\nIn FastAPI, a dependency (get_current_user) checks the wristband and gives your route a CurrentUser object.",
      terms: [
        ["Authentication (AuthN)", "Proving WHO you are (checking the token)"],
        ["Authorization (AuthZ)", "Deciding WHAT you may do or see"],
        ["JWT", "JSON Web Token: signed text containing claims like user id and expiry"],
        ["Claim", "One piece of info inside the token: sub (user id), tenant_id, exp"],
      ],
      code: [
        { file: "app/auth.py", source: AUTH, note: "Tested: a valid token → CurrentUser; an expired token → 401; no token → rejected." },
        {
          file: "app/api/documents.py: using it",
          source: py`@router.get("/{document_id}", response_model=DocumentOut)
def get_document(
    document_id: int,
    user: CurrentUser = Depends(get_current_user),
    service: DocumentService = Depends(get_service),
):
    return service.get(user.tenant_id, document_id)  # tenant comes from the TOKEN, not from the client`,
        },
      ],
      engineering:
        "Verify signature, algorithm, audience and expiry; never trust a tenant_id sent in the body or query string. JWT payloads are only base64-encoded, not encrypted: never put secrets in them. In real systems an identity provider (Auth0, Keycloak, Entra ID, Cognito) issues tokens via OAuth2/OpenID Connect, and your API only verifies them.",
      takeaway: "The token says who you are. Take tenant_id from the token, never from the request.",
    },
    {
      kind: "single",
      id: "m2-e2",
      q: "This endpoint lets a lawyer read ANY firm's contract by changing the number in the URL. Why?",
      code: py`@router.get("/{document_id}")
def get_document(document_id: int, user: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.get(Document, document_id)`,
      options: [
        "The token isn't verified",
        "The query ignores user.tenant_id, so it's logged in but never checks ownership",
        "document_id should be a string",
        "It should be a POST",
      ],
      answer: 1,
      explain: "Authentication works (we know WHO), but authorization is missing (we never check it's THEIR document). This is the #1 API vulnerability (called BOLA or IDOR). Fix: get_for_tenant(document_id, user.tenant_id), like the repository in Module 0.",
    },
    {
      kind: "codefill",
      id: "m2-e3",
      q: "Complete the dependency that turns a token into the current user.",
      file: "app/auth.py",
      template: py`def get_current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)) -> CurrentUser:
    try:
        claims = jwt.{{S1}}(creds.credentials, SECRET, algorithms=["HS256"], audience="docqa")
    except jwt.PyJWTError:
        raise HTTPException(status_code={{S2}}, detail="Invalid or expired token")
    return CurrentUser(user_id=int(claims["sub"]), tenant_id=claims[{{S3}}])`,
      slots: { S1: "decode", S2: "401", S3: '"tenant_id"' },
      distractors: ["encode", "403", '"title"'],
      explain: "The server DECODES and verifies the token. A bad or expired token means 'we don't know who you are', so 401. tenant_id is read from the signed claims.",
    },
    {
      kind: "concept",
      title: "Slow work: answer now, finish in the background (202)",
      simple:
        "Processing a 200-page PDF (parse, chunk, embed) can take minutes. If the request waits that long, the browser times out and your server is blocked.\n\nInstead: accept the job, answer immediately with 202 Accepted and an id, do the work in the background, and let the client ask 'is it done?' later. Like a dry cleaner giving you a ticket.",
      terms: [
        ["202 Accepted", "'Got it, I'll do it later'"],
        ["Background task", "Work that runs after the response has been sent"],
        ["Queue + worker", "The production version: jobs wait in a queue, separate worker processes do them"],
      ],
      code: [{ file: "app/jobs.py", source: JOBS, note: "Tested: POST returns 202 'queued' immediately, and the status becomes 'done' afterwards." }],
      diagram: `sequenceDiagram
  participant C as Client
  participant A as API
  participant B as Background task
  C->>A: POST /documents/5/process
  A-->>C: 202 Accepted (status queued)
  A->>B: start processing doc 5
  B->>B: parse, chunk, embed
  C->>A: GET /documents/5/status
  A-->>C: 200 (status done)`,
      engineering:
        "FastAPI BackgroundTasks run in the same process: fine for small things, but jobs are lost if the server restarts, and heavy work competes with your API. Production uses a queue (Redis, RabbitMQ, or a Postgres table) plus separate worker processes (Celery, RQ, Arq, Dramatiq), with the job status stored in the database. That's Module 3/4 material, built on exactly this pattern.",
      takeaway: "Long work → 202 + id → background → client checks status.",
    },
    {
      kind: "codefill",
      id: "m2-e4",
      q: "Complete the endpoint that starts processing in the background.",
      file: "app/jobs.py",
      template: py`@router.post("/documents/{doc_id}/process", status_code=status.{{S1}})
def start_processing(doc_id: int, background: {{S2}}):
    STATUS[doc_id] = "queued"
    background.{{S3}}(process_document, doc_id)
    return {"doc_id": doc_id, "status": "queued"}`,
      slots: { S1: "HTTP_202_ACCEPTED", S2: "BackgroundTasks", S3: "add_task" },
      distractors: ["HTTP_200_OK", "Depends", "run"],
      explain: "202 tells the client the work isn't finished yet. FastAPI injects BackgroundTasks; add_task schedules the function to run after the response is sent.",
    },
    {
      kind: "concept",
      title: "Streaming LLM answers token by token (SSE)",
      simple:
        "LLMs write their answer piece by piece. Instead of making the user stare at a spinner for 10 seconds, send each piece as soon as it arrives. That's what ChatGPT-like interfaces do.\n\nThe simplest way over HTTP is Server-Sent Events (SSE): the server keeps the response open and writes lines like 'data: The ' and 'data: notice ', each followed by a blank line.",
      terms: [
        ["Streaming", "Sending the response in pieces as they're ready"],
        ["SSE", "Server-Sent Events: one-way stream from server to browser over plain HTTP"],
        ["WebSocket", "Two-way connection where both sides can send any time (voice, live collaboration)"],
        ["async generator", "An async def with yield: produces values one at a time"],
      ],
      code: [{ file: "app/stream.py", source: STREAM, note: "Tested: the client receives 'data: The ', 'data: notice ', … then 'data: [DONE]'. Swap fake_llm_tokens for your LLM SDK's streaming call." }],
      engineering:
        "The time to first token is what users perceive as speed. With SSE, watch for proxies that buffer responses, and handle the client disconnecting (stop calling the LLM, which also stops paying for tokens). Use WebSockets only when the client must also push data on the same connection.",
      takeaway: "LLM answers → stream with SSE. WebSocket only when both sides talk.",
    },
    {
      kind: "codefill",
      id: "m2-e5",
      q: "Complete the streaming endpoint.",
      file: "app/stream.py",
      template: py`@router.get("/ask/stream")
async def ask_stream(q: str):
    async def events():
        async for token in fake_llm_tokens(q):
            {{S1}} f"data: {token}\n\n"
        yield "data: [DONE]\n\n"

    return {{S2}}(events(), media_type={{S3}})`,
      slots: { S1: "yield", S2: "StreamingResponse", S3: '"text/event-stream"' },
      distractors: ["return", "JSONResponse", '"application/json"'],
      explain: "yield sends one event at a time (return would end the function after the first token). StreamingResponse keeps the connection open, and text/event-stream tells the browser it's SSE.",
    },
    {
      kind: "single",
      id: "m2-e6",
      q: "Which one fits streaming an LLM answer to the browser, where the browser doesn't send anything else on that connection?",
      options: ["WebSocket", "Server-Sent Events (SSE)", "Polling every 100 ms", "Email"],
      answer: 1,
      explain: "SSE is one-way, simple, and works over normal HTTP. WebSockets are for when both sides send messages (e.g. a voice assistant).",
    },
    {
      kind: "concept",
      title: "Retries without double-charging (idempotency)",
      simple:
        "The network can drop the RESPONSE even though the server did the work. The client doesn't know, so it retries. For 'create payment' or 'send email', that means it happens twice!\n\nFix: the client sends a unique Idempotency-Key with the request. The server remembers 'key → result'. If the same key comes again, it returns the saved result instead of doing the work again.",
      terms: [
        ["Idempotent", "Doing it twice has the same effect as doing it once"],
        ["Retry", "Trying the same request again after a failure or timeout"],
        ["Timeout", "Maximum time you'll wait for an answer"],
      ],
      code: [
        {
          file: "Idea (simplified)",
          source: py`def create_payment(key: str, amount: int, db: Session):
    existing = db.get(IdempotencyRecord, key)
    if existing:
        return existing.response  # same key again → same answer, no second payment
    payment = charge(amount)
    db.add(IdempotencyRecord(key=key, response=payment.as_dict()))
    db.commit()  # in production: store the key in the SAME transaction as the payment
    return payment.as_dict()`,
          note: "Simplified to show the idea. The production version handles two identical requests arriving at the same time (a unique constraint on key).",
        },
      ],
      engineering:
        "Every outbound call needs a timeout. Retry only temporary failures (timeouts, 429, 503) with exponential backoff and jitter (wait 0.5 s, 1 s, 2 s… plus randomness), within an overall time budget. GET/PUT/DELETE are idempotent by design; POST needs an idempotency key.",
    },
    {
      kind: "multi",
      id: "m2-e7",
      q: "Which of these make retrying POST /payments safe?",
      options: [
        "An Idempotency-Key stored with the result",
        "Retrying instantly in a loop, 20 times",
        "Waiting longer between retries (exponential backoff with jitter)",
        "Storing the key in the same database transaction as the payment",
        "Removing the timeout",
      ],
      answers: [0, 2, 3],
      explain: "The key makes duplicates harmless; backoff avoids hammering a struggling server. Instant retry loops make outages worse, and without a timeout a request can hang forever.",
    },
    {
      kind: "order",
      id: "m2-e8",
      q: "Order what happens to an authenticated request in the DocQA API.",
      items: [
        "Request arrives with Authorization: Bearer <token>",
        "get_current_user verifies the token (else 401)",
        "Pydantic validates the JSON body (else 422)",
        "The service loads the document filtered by the user's tenant (else 404)",
        "Business logic runs",
        "Response serialized with the output schema",
      ],
      explain: "Who are you → is your data valid → are you allowed to touch THIS object → do the work → shape the answer.",
    },
  ],
};
