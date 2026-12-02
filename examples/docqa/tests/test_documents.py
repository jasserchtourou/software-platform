from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_create_and_get():
    r = client.post("/documents", json={"title": "  NDA Acme  "})
    assert r.status_code == 201
    doc = r.json()
    assert doc["title"] == "NDA Acme" and doc["status"] == "queued"
    assert set(doc) == {"id", "title", "status"}
    r = client.get(f"/documents/{doc['id']}")
    assert r.status_code == 200 and r.json() == doc


def test_validation_error():
    assert client.post("/documents", json={"title": ""}).status_code == 422
    assert client.post("/documents", json={}).status_code == 422


def test_not_found():
    assert client.get("/documents/999999").status_code == 404


def test_other_tenant_cannot_read():
    from app.api.documents import get_tenant_id

    doc = client.post("/documents", json={"title": "Secret"}).json()
    app.dependency_overrides[get_tenant_id] = lambda: 2
    try:
        assert client.get(f"/documents/{doc['id']}").status_code == 404
    finally:
        app.dependency_overrides.clear()
