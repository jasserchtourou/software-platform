import time

import jwt
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.ask import AskQuestion
from app.auth import SECRET, CurrentUser, get_current_user
from app.jobs import router as jobs_router
from app.stream import router as stream_router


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
    assert "Notice period: 30 days." in llm.prompts[0]


app = FastAPI()
app.include_router(stream_router)
app.include_router(jobs_router)


@app.get("/me")
def me(user: CurrentUser = Depends(get_current_user)):
    return user


client = TestClient(app)


def token(**extra):
    claims = {"sub": "7", "tenant_id": 3, "aud": "docqa", "exp": int(time.time()) + 60, **extra}
    return jwt.encode(claims, SECRET, algorithm="HS256")


def test_jwt():
    assert client.get("/me", headers={"Authorization": f"Bearer {token()}"}).json() == {"user_id": 7, "tenant_id": 3}
    assert client.get("/me", headers={"Authorization": f"Bearer {token(exp=1)}"}).status_code == 401
    assert client.get("/me").status_code in (401, 403)


def test_sse_stream():
    with client.stream("GET", "/ask/stream", params={"q": "notice?"}) as r:
        body = "".join(r.iter_text())
    assert "data: The \n\n" in body and body.endswith("data: [DONE]\n\n")


def test_background_job():
    r = client.post("/documents/5/process")
    assert r.status_code == 202 and r.json()["status"] == "queued"
    assert client.get("/documents/5/status").json()["status"] == "done"
