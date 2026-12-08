import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import config
from app.database import Base, get_db
from app.main import app

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


@pytest.fixture(autouse=True)
def clean_database():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(autouse=True)
def no_gemini_key(monkeypatch):
    monkeypatch.setattr(config, "GEMINI_API_KEY", "")


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_simplify_returns_demo_mode_without_gemini_key():
    response = client.post("/api/simplify", json={"text": "Pursuant to the agreement, the tenant shall be liable for all costs.", "level": "easy"})
    assert response.status_code == 200
    body = response.json()
    assert body["demo_mode"] is True
    assert body["level"] == "easy"
    assert body["simplified_text"]
    assert isinstance(body["summary"], list)
    assert isinstance(body["glossary"], list)
    assert body["reading_time_sec"] >= 1
    assert body["created_at"].endswith("Z")


def test_list_documents_returns_newest_first():
    for text in ("First document.", "Second document."):
        assert client.post("/api/simplify", json={"text": text}).status_code == 200
    response = client.get("/api/documents")
    assert response.status_code == 200
    items = response.json()
    assert len(items) == 2
    assert items[0]["preview"] == "Second document."
    assert items[1]["preview"] == "First document."
    assert items[0]["id"] > items[1]["id"]


def test_delete_document():
    document_id = client.post("/api/simplify", json={"text": "To be deleted."}).json()["id"]
    assert client.delete(f"/api/documents/{document_id}").status_code == 204
    assert client.get(f"/api/documents/{document_id}").status_code == 404
    assert client.delete(f"/api/documents/{document_id}").status_code == 404
