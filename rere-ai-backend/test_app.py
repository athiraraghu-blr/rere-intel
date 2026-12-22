import asyncio
import io
from datetime import datetime

import pytest
from httpx import ASGITransport, AsyncClient
from mongomock_motor import AsyncMongoMockClient as AsyncIOMotorClient

import app as app_module


@pytest.fixture
async def client(monkeypatch):
    mongo_client = AsyncIOMotorClient()
    database = mongo_client["rere_ai_test"]
    await database.returns.create_index("product_id")
    await database.returns.create_index("return_date")
    await database.returns.create_index("category")
    await database.reason_cache.create_index("normalized_reason", unique=True)

    monkeypatch.setattr(app_module, "db", database)
    monkeypatch.setattr(app_module, "mongodb_client", mongo_client)
    monkeypatch.setattr(app_module, "db_connected", True)
    monkeypatch.setattr(app_module, "GEMINI_API_KEY", "")

    transport = ASGITransport(app=app_module.app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac, database


async def wait_for_job(client, database, job_id, timeout=5.0):
    for _ in range(int(timeout * 10)):
        job = await database.upload_jobs.find_one({"_id": job_id})
        if job and job.get("status") in ("complete", "failed"):
            return job
        await asyncio.sleep(0.1)
    return await database.upload_jobs.find_one({"_id": job_id})


def make_csv(rows):
    buf = io.StringIO()
    buf.write("order_id,product_id,product_name,return_date,quantity,reason\n")
    for r in rows:
        buf.write(
            f"{r.get('order_id','')},{r.get('product_id','')},{r.get('product_name','')},"
            f"{r.get('return_date','')},{r.get('quantity','')},{r.get('reason','')}\n"
        )
    return buf.getvalue().encode("utf-8")


@pytest.mark.asyncio
async def test_health(client):
    ac, _ = client
    resp = await ac.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["database"] in ("connected", "disconnected")
    assert body["gemini"] == "not_configured"


@pytest.mark.asyncio
async def test_keyword_fallback_classifier():
    app_module.GEMINI_API_KEY = ""
    result = await app_module.categorize_reasons(
        ["the shirt is too small", "screen is cracked", "changed my mind", "delivery was late"]
    )
    assert result["the shirt is too small"]["category"] == "incorrect_size"
    assert result["the shirt is too small"]["confidence"] <= 0.3
    assert result["screen is cracked"]["category"] == "damaged_product"
    assert result["changed my mind"]["category"] == "other"
    assert result["delivery was late"]["category"] == "delivery_delay"


@pytest.mark.asyncio
async def test_upload_valid_csv(client):
    ac, database = client
    rows = [
        {"order_id": "ORD-1", "product_id": "P001", "product_name": "Widget", "return_date": "2026-01-10", "quantity": 1, "reason": "too small"},
        {"order_id": "ORD-2", "product_id": "P002", "product_name": "Gadget", "return_date": "2026-01-11", "quantity": 2, "reason": "cracked screen"},
    ]
    resp = await ac.post(
        "/api/returns/upload",
        files={"file": ("returns.csv", make_csv(rows), "text/csv")},
    )
    assert resp.status_code == 202
    job_id = resp.json()["job_id"]

    job = await wait_for_job(ac, database, job_id)
    assert job["status"] == "complete"
    assert job["total_rows"] == 2
    assert job["inserted"] == 2
    assert job["skipped"] == 0
    assert job["categorization_done"] is True

    status_resp = await ac.get(f"/api/upload/{job_id}/status")
    assert status_resp.status_code == 200
    sb = status_resp.json()
    assert sb["job_id"] == job_id
    assert sb["inserted"] == 2

    count = await database.returns.count_documents({})
    assert count == 2


@pytest.mark.asyncio
async def test_upload_mixed_valid_invalid_rows(client):
    ac, database = client
    rows = [
        {"order_id": "ORD-1", "product_id": "P001", "product_name": "Widget", "return_date": "2026-01-10", "quantity": 1, "reason": "too small"},
        {"order_id": "", "product_id": "P002", "product_name": "Gadget", "return_date": "not-a-date", "quantity": -1, "reason": ""},
        {"order_id": "ORD-3", "product_id": "P003", "product_name": "Thing", "return_date": "2026-01-12", "quantity": 3, "reason": "broken"},
    ]
    resp = await ac.post(
        "/api/returns/upload",
        files={"file": ("mixed.csv", make_csv(rows), "text/csv")},
    )
    assert resp.status_code == 202
    job_id = resp.json()["job_id"]
    job = await wait_for_job(ac, database, job_id)
    assert job["status"] == "complete"
    assert job["total_rows"] == 3
    assert job["inserted"] == 2
    assert job["skipped"] == 1
    assert len(job["errors"]) == 1
    assert job["errors"][0]["row"] == 2


@pytest.mark.asyncio
async def test_upload_unsupported_file(client):
    ac, _ = client
    resp = await ac.post(
        "/api/returns/upload",
        files={"file": ("data.txt", b"hello", "text/plain")},
    )
    assert resp.status_code == 415
    assert resp.json()["error"]["code"] == "unsupported_media_type"


@pytest.mark.asyncio
async def test_upload_missing_required_column(client):
    ac, database = client
    buf = io.StringIO()
    buf.write("order_id,product_id,product_name\n")
    buf.write("ORD-1,P001,Widget\n")
    resp = await ac.post(
        "/api/returns/upload",
        files={"file": ("bad.csv", buf.getvalue().encode("utf-8"), "text/csv")},
    )
    assert resp.status_code == 202
    job_id = resp.json()["job_id"]
    job = await wait_for_job(ac, database, job_id)
    assert job["status"] == "complete"
    assert job["inserted"] == 0
    assert job["skipped"] == 1
    assert "Missing required column" in job["errors"][0]["message"]


@pytest.mark.asyncio
async def test_manual_create_and_list(client):
    ac, database = client
    resp = await ac.post(
        "/api/returns",
        json={
            "product_id": "P001",
            "product_name": "Widget",
            "order_id": "ORD-9",
            "return_date": "2026-02-01",
            "quantity": 2,
            "raw_reason": "does not fit",
        },
    )
    assert resp.status_code == 201
    record = resp.json()
    assert record["id"]
    assert record["category"] == "incorrect_size"
    assert record["category_label"] == "Incorrect size"
    assert record["source"] == "manual"
    assert record["raw_reason"] == "does not fit"

    resp = await ac.get("/api/returns")
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 1
    assert len(body["items"]) == 1

    resp = await ac.get(f"/api/returns/{record['id']}", )
    assert resp.status_code == 204

    resp = await ac.get("/api/returns")
    assert resp.json()["total"] == 0


@pytest.mark.asyncio
async def test_manual_create_validation(client):
    ac, _ = client
    resp = await ac.post(
        "/api/returns",
        json={
            "product_id": "",
            "product_name": "Widget",
            "return_date": "2026-02-01",
            "quantity": 0,
            "raw_reason": "",
        },
    )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "validation_error"

    resp = await ac.post(
        "/api/returns",
        json={
            "product_id": "P001",
            "product_name": "Widget",
            "return_date": "2026-02-01",
            "quantity": 1,
            "raw_reason": "x" * 501,
        },
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_analytics_endpoints(client):
    ac, database = client
    await database.returns.insert_many(
        [
            {
                "product_id": "P001", "product_name": "Widget", "order_id": "O1",
                "return_date": datetime(2026, 1, 10), "quantity": 1,
                "raw_reason": "too small", "category": "incorrect_size",
                "category_confidence": 0.9, "source": "manual", "created_at": datetime.utcnow(),
            },
            {
                "product_id": "P001", "product_name": "Widget", "order_id": "O2",
                "return_date": datetime(2026, 1, 12), "quantity": 1,
                "raw_reason": "cracked", "category": "damaged_product",
                "category_confidence": 0.9, "source": "manual", "created_at": datetime.utcnow(),
            },
            {
                "product_id": "P002", "product_name": "Gadget", "order_id": "O3",
                "return_date": datetime(2026, 2, 5), "quantity": 1,
                "raw_reason": "too small", "category": "incorrect_size",
                "category_confidence": 0.9, "source": "manual", "created_at": datetime.utcnow(),
            },
        ]
    )

    resp = await ac.get("/api/analytics/summary")
    assert resp.status_code == 200
    body = resp.json()
    assert body["total_returns"] == 3
    assert body["products_affected"] == 2
    cats = {c["category"]: c for c in body["categories"]}
    assert cats["incorrect_size"]["count"] == 2
    assert cats["incorrect_size"]["label"] == "Incorrect size"
    assert cats["damaged_product"]["label"] == "Damaged product"
    assert abs(cats["incorrect_size"]["percentage"] - 66.67) < 0.1

    resp = await ac.get("/api/analytics/products")
    assert resp.status_code == 200
    pbody = resp.json()
    assert len(pbody["items"]) == 2
    widget = next(i for i in pbody["items"] if i["product_id"] == "P001")
    assert widget["return_count"] == 2

    resp = await ac.get("/api/analytics/trends")
    assert resp.status_code == 200
    tbody = resp.json()
    assert len(tbody["months"]) == 12
    assert len(tbody["total"]) == 12

    resp = await ac.get("/api/analytics/trends?split_by_category=true")
    assert resp.status_code == 200
    tbody = resp.json()
    assert "by_category" in tbody
    assert "incorrect_size" in tbody["by_category"]


@pytest.mark.asyncio
async def test_list_returns_filters(client):
    ac, database = client
    await database.returns.insert_many(
        [
            {
                "product_id": "P001", "product_name": "Widget",
                "return_date": datetime(2026, 1, 10), "quantity": 1,
                "raw_reason": "too small", "category": "incorrect_size",
                "category_confidence": 0.9, "source": "manual", "created_at": datetime.utcnow(),
            },
            {
                "product_id": "P002", "product_name": "Gadget",
                "return_date": datetime(2026, 2, 5), "quantity": 1,
                "raw_reason": "cracked", "category": "damaged_product",
                "category_confidence": 0.9, "source": "manual", "created_at": datetime.utcnow(),
            },
        ]
    )

    resp = await ac.get("/api/returns?category=incorrect_size")
    assert resp.status_code == 200
    assert resp.json()["total"] == 1

    resp = await ac.get("/api/returns?product_id=P002")
    assert resp.json()["total"] == 1

    resp = await ac.get("/api/returns?date_from=2026-02-01&date_to=2026-02-28")
    assert resp.json()["total"] == 1

    resp = await ac.get("/api/returns?search=Widget")
    assert resp.json()["total"] == 1

    resp = await ac.get("/api/returns?page=1&page_size=1")
    assert resp.json()["page_size"] == 1
    assert len(resp.json()["items"]) == 1


@pytest.mark.asyncio
async def test_delete_not_found(client):
    ac, _ = client
    import bson

    resp = await ac.delete("/api/returns/000000000000000000000000")
    assert resp.status_code == 404
    assert resp.json()["error"]["code"] == "not_found"


@pytest.mark.asyncio
async def test_insights_empty_and_not_configured(client):
    ac, database = client
    resp = await ac.get("/api/insights")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "empty"
    assert body["items"] == []

    resp = await ac.post("/api/insights/refresh")
    assert resp.status_code == 200
    assert resp.json()["status"] == "empty"


@pytest.mark.asyncio
async def test_monthly_report(client):
    ac, database = client
    await database.returns.insert_many(
        [
            {
                "product_id": "P001", "product_name": "Widget",
                "return_date": datetime(2026, 3, 5), "quantity": 1,
                "raw_reason": "too small", "category": "incorrect_size",
                "category_confidence": 0.9, "source": "manual", "created_at": datetime.utcnow(),
            },
            {
                "product_id": "P001", "product_name": "Widget",
                "return_date": datetime(2026, 3, 6), "quantity": 1,
                "raw_reason": "cracked", "category": "damaged_product",
                "category_confidence": 0.9, "source": "manual", "created_at": datetime.utcnow(),
            },
        ]
    )

    resp = await ac.get("/api/reports/monthly?month=2026-03")
    assert resp.status_code == 200
    body = resp.json()
    assert body["month"] == "2026-03"
    assert body["total"] == 2
    assert body["previous_month_total"] == 0
    assert len(body["category_breakdown"]) == 2
    assert len(body["top_products"]) == 1
    assert isinstance(body["summary"], str)

    resp = await ac.get("/api/reports/monthly/pdf?month=2026-03")
    assert resp.status_code == 200
    assert resp.headers["content-type"] == "application/pdf"
    assert resp.content.startswith(b"%PDF")


@pytest.mark.asyncio
async def test_database_unavailable_when_disconnected(monkeypatch):
    monkeypatch.setattr(app_module, "db_connected", False)
    transport = ASGITransport(app=app_module.app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        resp = await ac.get("/api/analytics/summary")
        assert resp.status_code == 503
        assert resp.json()["error"]["code"] == "database_unavailable"
