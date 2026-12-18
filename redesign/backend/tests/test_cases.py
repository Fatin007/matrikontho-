"""Case routing and role rules, without Supabase."""

import pytest
from fastapi.testclient import TestClient

from app import cases, main
from app.auth import CurrentUser, current_user


class _Query:
    def __init__(self, rows):
        self.rows = rows

    def __getattr__(self, _name):  # select / eq / order ... all chain
        return lambda *a, **k: self

    def execute(self):
        return type("R", (), {"data": self.rows})()


class _FakeAdmin:
    def __init__(self, workers):
        self.workers = workers

    def table(self, _name):
        return _Query(list(self.workers))


def _worker(id, hc="", area="", created="2026-12-01"):
    return {"id": id, "full_name": id, "health_complex": hc, "assigned_area": area, "is_demo": False, "created_at": created}


@pytest.fixture
def as_role(monkeypatch):

    def login(role):
        profile = {"id": "u1", "role": role, "full_name": "রিনা", "phone": "01712345678",
                   "health_complex": "", "assigned_area": ""}
        main.app.dependency_overrides[current_user] = lambda: CurrentUser(profile=profile, db=None)
        return TestClient(main.app)

    yield login
    main.app.dependency_overrides.clear()


def test_routing_prefers_hospital_then_area_then_newest_worker(monkeypatch):
    workers = [
        _worker("newest", created="2026-12-10"),
        _worker("area_hw", area="সদর দক্ষিণ"),
        _worker("hosp_hw", hc="কুমিল্লা মেডিকেল কলেজ হাসপাতাল"),
    ]
    monkeypatch.setattr(cases, "admin_client", lambda: _FakeAdmin(workers))
    assert cases._match_worker("কুমিল্লা মেডিকেল কলেজ হাসপাতাল (ComMC)", "")[0]["id"] == "hosp_hw"
    assert cases._match_worker("অন্য হাসপাতাল", "সদর দক্ষিণ")[0]["id"] == "area_hw"
    # no match: the newest approved worker
    assert cases._match_worker("অন্য", "অন্য")[0]["id"] == "newest"
    monkeypatch.setattr(cases, "admin_client", lambda: _FakeAdmin([]))
    assert cases._match_worker("x", "y")[0] is None


def test_unknown_risk_is_never_saved_as_low():
    assert cases.CASE_RISK["UNKNOWN"] != "Low Risk"


def test_csv_cells_cannot_run_as_formulas():
    assert cases._csv_cell("=HYPERLINK(\"x\")") == "'=HYPERLINK(\"x\")"
    assert cases._csv_cell("-2+3") == "'-2+3"
    assert cases._csv_cell(["রক্তপাত"]) == '["রক্তপাত"]'
    assert cases._csv_cell(None) == ""


def test_mother_cannot_use_worker_endpoints(as_role):
    c = as_role("mother")
    assert c.get("/cases").status_code == 403
    assert c.get("/assessments").status_code == 403
    assert c.patch("/cases/1/bp", json={"systolic": 150, "diastolic": 100}).status_code == 403


def test_worker_cannot_create_a_mother_case(as_role):
    r = as_role("health_worker").post("/cases", json={"extraction": {}, "hospital_id": "osm_n2333164534"})
    assert r.status_code == 403


def test_unknown_hospital_is_rejected(as_role):
    r = as_role("mother").post("/cases", json={"extraction": {}, "hospital_id": "nope"})
    assert r.status_code == 400


def test_bp_out_of_range_is_rejected(as_role):
    r = as_role("health_worker").patch("/cases/1/bp", json={"systolic": 500, "diastolic": 100})
    assert r.status_code == 422


def test_hospital_list_is_usable():
    ids = [h["id"] for h in cases.NEARBY_HOSPITALS]
    assert len(ids) > 300 and len(set(ids)) == len(ids)
    for h in cases.NEARBY_HOSPITALS:
        assert h["name"] and h["area"] and h["ambulance_phone"] == "999"
        assert 20.5 < h["lat"] < 26.7 and 88.0 < h["lng"] < 92.7, h  # inside Bangladesh
