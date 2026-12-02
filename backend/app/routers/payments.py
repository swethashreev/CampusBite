import hashlib
import hmac
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..config import RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
from ..database import atomic_transaction, get_db, is_sqlite
from ..models import Order, Payment, User
from ..schemas import (
    OfflinePaymentConfirmRequest,
    OrderOut,
    RazorpayOrderInitRequest,
    RazorpayVerifyRequest,
)
from ..security import require_admin, require_student
from ..services.order_service import (
    load_order_full,
    place_order_atomic,
    serialize_order,
    validate_cart_totals,
)

router = APIRouter(prefix="/api/payments", tags=["Payments"])


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


@router.post("/razorpay/create-order")
def create_razorpay_order(
    payload: RazorpayOrderInitRequest,
    db: Session = Depends(get_db),
    current_student: User = Depends(require_student),
):
    """Initialize a Razorpay test-mode order (uses live test keys if configured, otherwise test simulator)."""
    total_amount = validate_cart_totals(db, payload.items)
    amount_paise = int(round(total_amount * 100))

    if RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET:
        import httpx

        resp = httpx.post(
            "https://api.razorpay.com/v1/orders",
            auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET),
            json={
                "amount": amount_paise,
                "currency": "INR",
                "receipt": f"cb_{current_student.user_id}_{int(utc_now().timestamp())}",
                "notes": {
                    "register_number": current_student.register_number,
                    "student_name": current_student.name,
                },
            },
            timeout=10.0,
        )
        if resp.status_code not in (200, 201):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unable to reach Razorpay test gateway.",
            )
        rzp_order = resp.json()
        return {
            "test_mode": False,
            "key_id": RAZORPAY_KEY_ID,
            "gateway_order_id": rzp_order["id"],
            "amount": total_amount,
            "amount_paise": amount_paise,
            "currency": "INR",
        }

    # Built-in Razorpay Test Mode Simulator
    sim_order_id = f"order_rzp_test_{uuid.uuid4().hex[:14]}"
    return {
        "test_mode": True,
        "key_id": "rzp_test_CampusBiteSim",
        "gateway_order_id": sim_order_id,
        "amount": total_amount,
        "amount_paise": amount_paise,
        "currency": "INR",
    }


@router.post("/razorpay/verify", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def verify_razorpay_payment(
    payload: RazorpayVerifyRequest,
    db: Session = Depends(get_db),
    current_student: User = Depends(require_student),
):
    """Verify Razorpay payment signature (or test simulator token) and place order atomically."""
    if RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET:
        if not payload.razorpay_signature:
            raise HTTPException(status_code=400, detail="Missing payment signature.")
        message = f"{payload.gateway_order_id}|{payload.razorpay_payment_id}".encode()
        expected = hmac.new(
            RAZORPAY_KEY_SECRET.encode(), message, hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(expected, payload.razorpay_signature):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Payment signature verification failed.",
            )
        verifier = "Razorpay Test Gateway"
    else:
        if not payload.gateway_order_id.startswith("order_rzp_test_") or not payload.razorpay_payment_id.startswith("pay_rzp_test_"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid simulated Razorpay test payment credentials.",
            )
        verifier = f"Razorpay Test Mode ({payload.payment_channel or 'UPI'})"

    order = place_order_atomic(
        db=db,
        user=current_student,
        items=payload.items,
        payment_method="Online Payment",
        payment_status="Paid",
        notes=payload.notes,
        transaction_id=payload.razorpay_payment_id,
        gateway_order_id=payload.gateway_order_id,
        verified_by=verifier,
    )
    return serialize_order(order)


@router.post("/offline/{order_id}/mark-paid", response_model=OrderOut)
def mark_offline_order_paid(
    order_id: int,
    payload: OfflinePaymentConfirmRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin marks an unpaid Pay-at-Canteen order as Paid after staff confirmation."""
    if not payload.staff_confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Canteen staff confirmation is required before marking an offline bill as Paid.",
        )

    with atomic_transaction(db):
        query = db.query(Order).filter(Order.order_id == order_id)
        if not is_sqlite:
            query = query.with_for_update()
        order = query.first()

        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")
        if order.payment_method != "Pay at Canteen":
            raise HTTPException(status_code=400, detail="Only offline Pay at Canteen orders can be marked paid here.")
        if order.order_status == "Cancelled":
            raise HTTPException(status_code=400, detail="Cannot mark a cancelled order as Paid.")
        if order.payment_status == "Paid":
            raise HTTPException(status_code=400, detail="This order is already marked as Paid.")

        now = utc_now()
        order.payment_status = "Paid"
        order.updated_at = now

        payment = db.query(Payment).filter(Payment.order_id == order.order_id).first()
        cash_tx_id = f"CASH-{now.strftime('%y%m%d')}-{order.order_id:04d}"
        if payment:
            payment.payment_status = "Paid"
            payment.transaction_id = cash_tx_id
            payment.payment_date = now
            payment.verified_by = f"Staff Confirmed ({admin.register_number})"
        else:
            db.add(
                Payment(
                    order_id=order.order_id,
                    payment_method="Pay at Canteen",
                    transaction_id=cash_tx_id,
                    amount=order.total_amount,
                    payment_status="Paid",
                    payment_date=now,
                    verified_by=f"Staff Confirmed ({admin.register_number})",
                )
            )

    updated = load_order_full(db, order_id)
    return serialize_order(updated)


@router.post("/verify-gateway/{order_id}")
def verify_online_payment_with_gateway(
    order_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Verify an online payment transaction against Razorpay or test ledger."""
    order = load_order_full(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if order.payment_method != "Online Payment":
        raise HTTPException(status_code=400, detail="Not an online payment order.")
    payment = order.payments[-1] if order.payments else None
    if not payment or not payment.transaction_id:
        raise HTTPException(status_code=404, detail="No gateway transaction record found.")

    if RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET and not payment.transaction_id.startswith("pay_rzp_test_"):
        import httpx

        resp = httpx.get(
            f"https://api.razorpay.com/v1/payments/{payment.transaction_id}",
            auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET),
            timeout=10.0,
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=502, detail="Failed to verify payment with Razorpay API.")
        data = resp.json()
        verified = data.get("status") in ("captured", "authorized")
        gateway_status = data.get("status", "unknown")
    else:
        verified = payment.payment_status == "Paid"
        gateway_status = "captured (Razorpay Test Mode)" if verified else payment.payment_status

    return {
        "order_id": order.order_id,
        "order_code": order.order_code,
        "transaction_id": payment.transaction_id,
        "gateway_order_id": payment.gateway_order_id,
        "amount": round(float(payment.amount), 2),
        "verified": verified,
        "gateway_status": gateway_status,
        "verified_by": payment.verified_by or f"Checked by {admin.register_number}",
        "payment_date": payment.payment_date.isoformat(),
    }
