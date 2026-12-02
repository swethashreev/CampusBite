import os
import tempfile
from pathlib import Path

# Point DATABASE_URL to a clean temporary SQLite file before importing app modules
_tmp_dir = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_tmp_dir.name) / 'test_campusbite.db'}"

from fastapi.testclient import TestClient  # noqa: E402
import pytest  # noqa: E402

from app.database import engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c
    engine.dispose()


def get_token(client: TestClient, reg: str, password: str) -> str:
    resp = client.post("/api/auth/login", json={"register_number": reg, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


def test_health_and_seeded_login(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    # Student login
    s_res = client.post("/api/auth/login", json={"register_number": "22CS101", "password": "Student@123"})
    assert s_res.status_code == 200
    assert s_res.json()["user"]["role"] == "student"

    # Admin login
    a_res = client.post("/api/auth/login", json={"register_number": "ADMIN001", "password": "Admin@123"})
    assert a_res.status_code == 200
    assert a_res.json()["user"]["role"] == "admin"

    # Wrong password rejected
    bad = client.post("/api/auth/login", json={"register_number": "22CS101", "password": "WrongPassword"})
    assert bad.status_code == 401


def test_rbac_blocks_student_from_admin_endpoints(client):
    student_token = get_token(client, "22CS101", "Student@123")
    headers = {"Authorization": f"Bearer {student_token}"}

    assert client.get("/api/admin/students", headers=headers).status_code == 403
    assert client.get("/api/admin/stats", headers=headers).status_code == 403
    assert (
        client.post(
            "/api/foods",
            headers=headers,
            data={"food_name": "Hack Item", "category": "Snacks", "price": "10", "available_quantity": "5"},
        ).status_code
        == 403
    )


def test_oversell_and_out_of_stock_prevention(client):
    student_token = get_token(client, "22CS101", "Student@123")
    headers = {"Authorization": f"Bearer {student_token}"}

    foods = client.get("/api/foods", headers=headers).json()
    # Find out-of-stock item (Grilled Veg Club Sandwich)
    oos = next(f for f in foods if f["available_quantity"] == 0)
    resp_oos = client.post(
        "/api/orders/offline",
        headers=headers,
        json={"items": [{"food_id": oos["food_id"], "quantity": 1}]},
    )
    assert resp_oos.status_code == 400

    # Find Paneer Thali (4 left) and try ordering 5
    limited = next(f for f in foods if f["food_name"] == "Campus Special Paneer Thali")
    resp_over = client.post(
        "/api/orders/offline",
        headers=headers,
        json={"items": [{"food_id": limited["food_id"], "quantity": limited["available_quantity"] + 1}]},
    )
    assert resp_over.status_code == 400


def test_online_payment_idempotency_and_stock_deduction(client):
    student_token = get_token(client, "22CS102", "Student@123")
    headers = {"Authorization": f"Bearer {student_token}"}

    foods_before = client.get("/api/foods", headers=headers).json()
    dosa = next(f for f in foods_before if f["food_name"] == "Crispy Masala Dosa")
    initial_qty = dosa["available_quantity"]

    init_res = client.post(
        "/api/payments/razorpay/create-order",
        headers=headers,
        json={"items": [{"food_id": dosa["food_id"], "quantity": 2}]},
    )
    assert init_res.status_code == 200
    gw_order_id = init_res.json()["gateway_order_id"]

    verify_payload = {
        "gateway_order_id": gw_order_id,
        "razorpay_payment_id": "pay_rzp_test_unique001",
        "items": [{"food_id": dosa["food_id"], "quantity": 2}],
        "payment_channel": "UPI",
    }
    order_res1 = client.post("/api/payments/razorpay/verify", headers=headers, json=verify_payload)
    assert order_res1.status_code == 201
    order1 = order_res1.json()
    assert order1["payment_status"] == "Paid"
    assert order1["total_amount"] == dosa["price"] * 2

    # Duplicate verify call with same gateway_order_id must NOT double-deduct stock
    order_res2 = client.post("/api/payments/razorpay/verify", headers=headers, json=verify_payload)
    assert order_res2.status_code == 201
    assert order_res2.json()["order_id"] == order1["order_id"]

    dosa_after = client.get(f"/api/foods/{dosa['food_id']}", headers=headers).json()
    assert dosa_after["available_quantity"] == initial_qty - 2


def test_offline_order_admin_workflow_and_cancellation_restore(client):
    student_token = get_token(client, "23EC205", "Student@123")
    admin_token = get_token(client, "ADMIN001", "Admin@123")
    s_headers = {"Authorization": f"Bearer {student_token}"}
    a_headers = {"Authorization": f"Bearer {admin_token}"}

    # 1. Place offline order for Paneer Thali (4 remaining -> order 2)
    foods = client.get("/api/foods", headers=s_headers).json()
    thali = next(f for f in foods if f["food_name"] == "Campus Special Paneer Thali")
    qty_before = thali["available_quantity"]

    off_res = client.post(
        "/api/orders/offline",
        headers=s_headers,
        json={"items": [{"food_id": thali["food_id"], "quantity": 2}]},
    )
    assert off_res.status_code == 201
    order = off_res.json()
    assert order["payment_method"] == "Pay at Canteen"
    assert order["payment_status"] == "Unpaid"
    assert order["order_status"] == "Pending"

    # Completing before paying must fail
    fail_complete = client.patch(
        f"/api/orders/{order['order_id']}/status",
        headers=a_headers,
        json={"order_status": "Completed"},
    )
    assert fail_complete.status_code == 400

    # Admin advances status Accepted -> Preparing -> Ready for Pickup
    for st in ("Accepted", "Preparing", "Ready for Pickup"):
        up = client.patch(
            f"/api/orders/{order['order_id']}/status",
            headers=a_headers,
            json={"order_status": st},
        )
        assert up.status_code == 200
        assert up.json()["order_status"] == st

    # Admin verifies staff cash collection & marks Paid
    paid_res = client.post(
        f"/api/payments/offline/{order['order_id']}/mark-paid",
        headers=a_headers,
        json={"staff_confirmed": True},
    )
    assert paid_res.status_code == 200
    assert paid_res.json()["payment_status"] == "Paid"

    # Now Admin completes the order
    done = client.patch(
        f"/api/orders/{order['order_id']}/status",
        headers=a_headers,
        json={"order_status": "Completed"},
    )
    assert done.status_code == 200
    assert done.json()["order_status"] == "Completed"

    # 2. Test rejection/cancellation restores stock cleanly
    off2 = client.post(
        "/api/orders/offline",
        headers=s_headers,
        json={"items": [{"food_id": thali["food_id"], "quantity": 2}]},
    ).json()
    thali_mid = client.get(f"/api/foods/{thali['food_id']}", headers=s_headers).json()
    assert thali_mid["available_quantity"] == qty_before - 4
    assert thali_mid["availability_status"] == "Out of Stock"

    cancel_res = client.patch(
        f"/api/orders/{off2['order_id']}/status",
        headers=a_headers,
        json={"order_status": "Cancelled"},
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["order_status"] == "Cancelled"

    thali_restored = client.get(f"/api/foods/{thali['food_id']}", headers=s_headers).json()
    assert thali_restored["available_quantity"] == qty_before - 2
    assert thali_restored["availability_status"] == "Available"


def test_admin_food_crud_and_stock_auto_toggle(client):
    admin_token = get_token(client, "ADMIN001", "Admin@123")
    a_headers = {"Authorization": f"Bearer {admin_token}"}

    create_res = client.post(
        "/api/foods",
        headers=a_headers,
        data={
            "food_name": "Mango Lassi",
            "description": "Chilled Alphonso mango yogurt drink",
            "category": "Beverages",
            "price": "50",
            "available_quantity": "3",
            "availability_status": "Available",
        },
    )
    assert create_res.status_code == 201
    food_id = create_res.json()["food_id"]

    # Adjust stock to 0 -> automatically becomes Out of Stock
    zero_res = client.patch(
        f"/api/foods/{food_id}/stock",
        headers=a_headers,
        json={"available_quantity": 0},
    )
    assert zero_res.status_code == 200
    assert zero_res.json()["availability_status"] == "Out of Stock"

    # Restock by +5 -> automatically becomes Available
    restock_res = client.patch(
        f"/api/foods/{food_id}/stock",
        headers=a_headers,
        json={"delta": 5},
    )
    assert restock_res.status_code == 200
    assert restock_res.json()["available_quantity"] == 5
    assert restock_res.json()["availability_status"] == "Available"

    # Delete food permanently
    del_res = client.delete(f"/api/foods/{food_id}", headers=a_headers)
    assert del_res.status_code == 200
    assert client.get(f"/api/foods/{food_id}", headers=a_headers).status_code == 404
