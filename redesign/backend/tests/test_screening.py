"""Screening API with a fake user and no AI keys (keyword fallback, no network)."""

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import accounts, main, screening
from app.auth import CurrentUser, current_user
from modules.llm_extractor import extract_symptoms
from modules.triage_engine import assess

DEMO_CASES = json.loads((Path(__file__).resolve().parent.parent / "data" / "demo_cases.json").read_text("utf-8"))


@pytest.fixture
def client(monkeypatch):
    for key in ("GEMINI_API_KEY", "GOOGLE_API_KEY", "GROQ_API_KEY", "ELEVENLABS_API_KEY"):
        monkeypatch.delenv(key, raising=False)
    monkeypatch.setattr(accounts, "ensure_demo_worker", lambda: None)
    monkeypatch.setattr(screening, "_calls", screening.defaultdict(int))
    main.app.dependency_overrides[current_user] = lambda: CurrentUser(profile={"id": "u1", "role": "mother"}, db=None)
    with TestClient(main.app) as c:
        yield c
    main.app.dependency_overrides.clear()


def _extract(client, text, info=None):
    r = client.post("/screening/extract", data={"transcript": text, "case_info": json.dumps(info or {})})
    assert r.status_code == 200, r.text
    return r.json()


def test_screening_needs_login():
    assert TestClient(main.app).post("/screening/assess", json={"extraction": {}}).status_code == 401


@pytest.mark.parametrize("case", DEMO_CASES, ids=[c["case"] for c in DEMO_CASES])
def test_api_gives_same_risk_as_the_modules(client, case):
    # The Streamlit app called these modules directly; the API must not change the outcome.
    ctx = screening._context(screening.CaseInfo())
    expected = assess(extract_symptoms(case["transcript"], context=ctx), context=ctx)["risk_level"]
    ext = _extract(client, case["transcript"])["extraction"]
    got = client.post("/screening/assess", json={"extraction": ext}).json()
    assert got["result"]["risk_level"] == expected
    assert got["advice"]


def test_bleeding_is_high_and_asks_a_follow_up(client):
    body = _extract(client, "আমার গর্ভাবস্থায় রক্তপাত হচ্ছে")
    assert body["extraction"]["bleeding"] is True
    assert body["follow_up"]["key"] == "bleeding" and body["follow_up"]["yes_no"] is True
    nxt = client.post("/screening/follow-up", json={"extraction": body["extraction"], "asked_keys": ["bleeding"]})
    assert nxt.json()["follow_up"] is None or nxt.json()["follow_up"]["key"] != "bleeding"
    res = client.post("/screening/assess", json={"extraction": body["extraction"]}).json()
    assert res["result"]["risk_level"] == "HIGH"


def test_text_answer_keeps_what_the_mother_confirmed(client):
    ext = _extract(client, "মাথা ব্যথা করছে")["extraction"]
    ext.update(bleeding=False, fever=True, user_confirmed=True)
    r = client.post(
        "/screening/answer",
        json={"extraction": ext, "transcript": "মাথা ব্যথা করছে", "key": "clarification",
              "question": "আর কী?", "answer": "রক্তপাত হচ্ছে", "asked_keys": []},
    ).json()
    assert r["extraction"]["bleeding"] is False  # her "no" wins over the new text
    assert r["extraction"]["fever"] is True
    assert r["transcript"] == "মাথা ব্যথা করছে রক্তপাত হচ্ছে"
    assert r["asked_keys"] == ["clarification"]


def test_extract_needs_text_or_audio(client):
    assert client.post("/screening/extract", data={"transcript": "  "}).status_code == 400


def test_bad_week_is_rejected(client):
    r = client.post("/screening/assess", json={"extraction": {}, "case_info": {"gestational_weeks": 80}})
    assert r.status_code == 422


def test_audio_too_big(client, monkeypatch):
    monkeypatch.setattr(screening, "MAX_AUDIO_BYTES", 10)
    r = client.post("/screening/transcribe", files={"audio": ("a.webm", b"x" * 11, "audio/webm")})
    assert r.status_code == 413


def test_daily_ai_limit(client, monkeypatch):
    monkeypatch.setattr(screening, "AI_CALLS_PER_DAY", 2)
    assert _extract(client, "জ্বর")
    assert _extract(client, "জ্বর")
    r = client.post("/screening/extract", data={"transcript": "জ্বর"})
    assert r.status_code == 429
