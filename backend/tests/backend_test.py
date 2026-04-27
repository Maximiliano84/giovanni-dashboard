"""Backend tests for Pizzeria Manager API.
Covers CRUD for varieties, expense-categories, sales, expenses,
plus stats endpoints and validations.
"""
import os
import time
import requests
import pytest

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://pizzeria-dashboard-2.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


# Container created data IDs to cleanup
created = {"varieties": [], "categories": [], "sales": [], "expenses": []}


@pytest.fixture(scope="module", autouse=True)
def cleanup(s):
    yield
    for sid in created["sales"]:
        s.delete(f"{API}/sales/{sid}")
    for eid in created["expenses"]:
        s.delete(f"{API}/expenses/{eid}")
    for vid in created["varieties"]:
        s.delete(f"{API}/varieties/{vid}")
    for cid in created["categories"]:
        s.delete(f"{API}/expense-categories/{cid}")


def test_root(s):
    r = s.get(f"{API}/")
    assert r.status_code == 200
    assert r.json().get("status") == "ok"


def test_variety_crud(s):
    # Create
    r = s.post(f"{API}/varieties", json={"name": "TEST_Muzza", "price": 15000})
    assert r.status_code == 200, r.text
    v = r.json()
    assert v["name"] == "TEST_Muzza"
    assert v["price"] == 15000
    assert "id" in v and "_id" not in v
    vid = v["id"]
    created["varieties"].append(vid)

    # List
    r = s.get(f"{API}/varieties")
    assert r.status_code == 200
    assert any(it["id"] == vid for it in r.json())
    assert all("_id" not in it for it in r.json())

    # Update name + price
    r = s.put(f"{API}/varieties/{vid}", json={"name": "TEST_Muzza2", "price": 16000})
    assert r.status_code == 200
    assert r.json()["name"] == "TEST_Muzza2"
    assert r.json()["price"] == 16000


def test_category_crud(s):
    r = s.post(f"{API}/expense-categories", json={"name": "TEST_Harina"})
    assert r.status_code == 200, r.text
    c = r.json()
    assert c["name"] == "TEST_Harina"
    assert "_id" not in c
    cid = c["id"]
    created["categories"].append(cid)

    r = s.get(f"{API}/expense-categories")
    assert r.status_code == 200
    assert any(it["id"] == cid for it in r.json())

    r = s.put(f"{API}/expense-categories/{cid}", json={"name": "TEST_Harina2"})
    assert r.status_code == 200
    assert r.json()["name"] == "TEST_Harina2"


def test_sale_create_with_auto_total(s):
    # Create variety to sell
    r = s.post(f"{API}/varieties", json={"name": "TEST_Napo", "price": 12500})
    vid = r.json()["id"]
    created["varieties"].append(vid)

    r = s.post(f"{API}/sales", json={"variety_id": vid, "quantity": 3})
    assert r.status_code == 200, r.text
    sale = r.json()
    assert sale["unit_price"] == 12500
    assert sale["quantity"] == 3
    assert sale["total"] == 37500
    assert sale["variety_name"] == "TEST_Napo"
    assert "_id" not in sale
    created["sales"].append(sale["id"])

    # Variety name change should propagate
    s.put(f"{API}/varieties/{vid}", json={"name": "TEST_NapoX"})
    r = s.get(f"{API}/sales")
    assert r.status_code == 200
    found = [x for x in r.json() if x["id"] == sale["id"]]
    assert found and found[0]["variety_name"] == "TEST_NapoX"


def test_sale_validations(s):
    r = s.post(f"{API}/varieties", json={"name": "TEST_V2", "price": 100})
    vid = r.json()["id"]
    created["varieties"].append(vid)

    r = s.post(f"{API}/sales", json={"variety_id": vid, "quantity": 0})
    assert r.status_code == 400
    r = s.post(f"{API}/sales", json={"variety_id": "no-existe", "quantity": 1})
    assert r.status_code == 404


def test_sales_date_filter_and_delete(s):
    r = s.post(f"{API}/varieties", json={"name": "TEST_VF", "price": 50})
    vid = r.json()["id"]
    created["varieties"].append(vid)
    r = s.post(f"{API}/sales", json={"variety_id": vid, "quantity": 2, "date": "2024-01-15"})
    sid = r.json()["id"]
    created["sales"].append(sid)

    r = s.get(f"{API}/sales", params={"start": "2024-01-01", "end": "2024-01-31"})
    assert r.status_code == 200
    assert any(x["id"] == sid for x in r.json())

    r = s.delete(f"{API}/sales/{sid}")
    assert r.status_code == 200
    created["sales"].remove(sid)


def test_expense_validations_and_propagation(s):
    r = s.post(f"{API}/expense-categories", json={"name": "TEST_C1"})
    cid = r.json()["id"]
    created["categories"].append(cid)

    # Invalid amount
    r = s.post(f"{API}/expenses", json={"category_id": cid, "amount": 0})
    assert r.status_code == 400
    # Invalid category
    r = s.post(f"{API}/expenses", json={"category_id": "missing", "amount": 100})
    assert r.status_code == 404

    # Valid
    r = s.post(f"{API}/expenses", json={"category_id": cid, "amount": 500, "description": "Test"})
    assert r.status_code == 200
    e = r.json()
    assert e["amount"] == 500
    assert e["category_name"] == "TEST_C1"
    eid = e["id"]
    created["expenses"].append(eid)

    # Update category name -> propagation
    s.put(f"{API}/expense-categories/{cid}", json={"name": "TEST_C1X"})
    r = s.get(f"{API}/expenses")
    found = [x for x in r.json() if x["id"] == eid]
    assert found and found[0]["category_name"] == "TEST_C1X"


def test_stats_summary(s):
    r = s.get(f"{API}/stats/summary")
    assert r.status_code == 200
    data = r.json()
    for k in ["today", "week", "month", "year"]:
        assert k in data
        for f in ["total_sales", "total_expenses", "profit", "quantity_sold", "sales_count", "expenses_count"]:
            assert f in data[k]


def test_stats_trends(s):
    r = s.get(f"{API}/stats/trends", params={"days": 30})
    assert r.status_code == 200
    arr = r.json()
    assert isinstance(arr, list) and len(arr) == 30
    assert all({"date", "sales", "expenses", "profit", "quantity"} <= set(x.keys()) for x in arr)


def test_stats_top_varieties(s):
    r = s.get(f"{API}/stats/top-varieties", params={"limit": 5, "period": "month"})
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_stats_expenses_breakdown(s):
    r = s.get(f"{API}/stats/expenses-breakdown", params={"period": "month"})
    assert r.status_code == 200
    assert isinstance(r.json(), list)


# ---------- /api/stats/historical ----------
def test_stats_historical_day(s):
    r = s.get(f"{API}/stats/historical", params={"date": "2026-04-25", "period": "day"})
    assert r.status_code == 200, r.text
    d = r.json()
    for k in ["period", "start", "end", "total_sales", "total_expenses", "profit",
              "quantity_sold", "sales_count", "expenses_count",
              "top_varieties", "expenses_breakdown", "daily", "sales", "expenses"]:
        assert k in d
    assert d["period"] == "day"
    assert d["start"] == "2026-04-25" and d["end"] == "2026-04-25"
    assert isinstance(d["daily"], list) and len(d["daily"]) == 1


def test_stats_historical_week_month(s):
    r = s.get(f"{API}/stats/historical", params={"date": "2026-04-25", "period": "week"})
    assert r.status_code == 200
    d = r.json()
    assert d["period"] == "week"
    # Monday to Sunday = 7 days
    assert len(d["daily"]) == 7

    r = s.get(f"{API}/stats/historical", params={"date": "2026-04-15", "period": "month"})
    assert r.status_code == 200
    d = r.json()
    assert d["period"] == "month"
    assert d["start"] == "2026-04-01" and d["end"] == "2026-04-30"
    assert len(d["daily"]) == 30


def test_stats_historical_invalid(s):
    r = s.get(f"{API}/stats/historical", params={"date": "not-a-date", "period": "day"})
    assert r.status_code == 400
    r = s.get(f"{API}/stats/historical", params={"date": "2026-04-25", "period": "decade"})
    assert r.status_code == 400


# ---------- /api/settings ----------
def test_settings_get_and_put_persistence(s):
    # GET initial - should be 200 with whatsapp_number present (empty or any string)
    r = s.get(f"{API}/settings")
    assert r.status_code == 200, r.text
    d = r.json()
    assert "whatsapp_number" in d
    assert isinstance(d["whatsapp_number"], str)
    original = d["whatsapp_number"]

    try:
        # PUT - strip non-digits
        r = s.put(f"{API}/settings", json={"whatsapp_number": "+54 9 (11) 2345-6789"})
        assert r.status_code == 200, r.text
        assert r.json()["whatsapp_number"] == "5491123456789"

        # GET to confirm persistence
        r = s.get(f"{API}/settings")
        assert r.status_code == 200
        assert r.json()["whatsapp_number"] == "5491123456789"

        # Overwrite with empty -> cleans to ''
        r = s.put(f"{API}/settings", json={"whatsapp_number": "abc-"})
        assert r.status_code == 200
        assert r.json()["whatsapp_number"] == ""
        r = s.get(f"{API}/settings")
        assert r.json()["whatsapp_number"] == ""
    finally:
        # Restore original number so we don't wipe user's data
        s.put(f"{API}/settings", json={"whatsapp_number": original})
