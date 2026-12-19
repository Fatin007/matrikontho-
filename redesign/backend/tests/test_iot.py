"""The ESP32 risk light endpoint."""

import pytest
from fastapi.testclient import TestClient

from app import iot, main, screening
from app.auth import CurrentUser, current_user

KEY = "test-device-key"


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("IOT_DEVICE_KEY", KEY)
    monkeypatch.setattr(iot, "_latest", {"seq": 0, "risk_level": None, "at": None})
    monkeypatch.setattr(screening, "_save_for_history", lambda *a: None)
    main.app.dependency_overrides[current_user] = lambda: CurrentUser(profile={"id": "u1", "role": "health_worker"}, db=None)
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


def test_each_assessment_bumps_the_counter_with_only_the_risk(client):
    high = {"transcript": "রক্তপাত", "bleeding": True}
    assert client.post("/screening/assess", json={"extraction": high}).status_code == 200
    r = client.get("/iot/latest", headers={"X-Device-Key": KEY}).json()
    assert r["seq"] == 1 and r["risk_level"] == "HIGH" and set(r) == {"seq", "risk_level", "at"}
    client.post("/screening/assess", json={"extraction": {}})
    assert client.get("/iot/latest", headers={"X-Device-Key": KEY}).json()["seq"] == 2


def test_wrong_or_missing_key_is_refused(client):
    assert client.get("/iot/latest").status_code == 401
    assert client.get("/iot/latest", headers={"X-Device-Key": "nope"}).status_code == 401


def test_off_without_a_key(client, monkeypatch):
    monkeypatch.delenv("IOT_DEVICE_KEY")
    assert client.get("/iot/latest", headers={"X-Device-Key": ""}).status_code == 503
