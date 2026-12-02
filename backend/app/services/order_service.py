from datetime import datetime, timezone
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from ..database import atomic_transaction, is_sqlite
from ..models import FoodItem, Order, OrderItem, Payment, User
from ..schemas import CartItemIn, OrderItemOut, OrderOut, PaymentOut


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def serialize_order(order: Order) -> OrderOut:
    latest_payment = order.payments[-1] if order.payments else None
    return OrderOut(
        order_id=order.order_id,
        order_code=order.order_code,
        user_id=order.user_id,
        student_name=order.user.name,
        student_register_number=order.user.register_number,
        student_department=order.user.department,
        student_year=order.user.year,
        student_phone=order.user.phone,
        student_email=order.user.email,
        order_date=order.order_date,
        total_amount=round(float(order.total_amount), 2),
        payment_method=order.payment_method,
        payment_status=order.payment_status,
        order_status=order.order_status,
        notes=order.notes,
        updated_at=order.updated_at,
        items=[
            OrderItemOut(
                order_item_id=item.order_item_id,
                food_id=item.food_id,
                food_name=item.food_name_snapshot,
                category=item.category_snapshot,
                quantity=item.quantity,
                unit_price=round(float(item.unit_price), 2),
                subtotal=round(float(item.subtotal), 2),
            )
            for item in order.items
        ],
        payment=PaymentOut.model_validate(latest_payment) if latest_payment else None,
    )


def load_order_full(db: Session, order_id: int) -> Optional[Order]:
    return (
        db.query(Order)
        .options(
            joinedload(Order.user),
            joinedload(Order.items),
            joinedload(Order.payments),
        )
        .filter(Order.order_id == order_id)
        .first()
    )


def validate_cart_totals(db: Session, items: List[CartItemIn]) -> float:
    """Read-only check of cart items & stock before opening payment gateway."""
    total = 0.0
    for item in items:
        food = db.query(FoodItem).filter(FoodItem.food_id == item.food_id).first()
        if not food:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Food item #{item.food_id} no longer exists.",
            )
        if food.availability_status != "Available" or food.available_quantity <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"'{food.food_name}' is currently out of stock or unavailable.",
            )
        if item.quantity > food.available_quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Only {food.available_quantity} unit(s) of '{food.food_name}' remaining.",
            )
        total += round(float(food.price) * item.quantity, 2)
    return round(total, 2)


def place_order_atomic(
    db: Session,
    user: User,
    items: List[CartItemIn],
    payment_method: str,
    payment_status: str,
    notes: Optional[str] = None,
    transaction_id: Optional[str] = None,
    gateway_order_id: Optional[str] = None,
    verified_by: Optional[str] = None,
) -> Order:
    """Atomically validate stock, deduct inventory, and create Order + Order_Items + Payment."""
    with atomic_transaction(db):
        # Idempotency guard for online payment verification retries
        if gateway_order_id:
            existing_payment = (
                db.query(Payment)
                .filter(
                    Payment.gateway_order_id == gateway_order_id,
                    Payment.payment_status == "Paid",
                )
                .first()
            )
            if existing_payment:
                existing_order = load_order_full(db, existing_payment.order_id)
                if existing_order:
                    return existing_order

        if transaction_id:
            existing_tx = (
                db.query(Payment)
                .filter(Payment.transaction_id == transaction_id)
                .first()
            )
            if existing_tx:
                existing_order = load_order_full(db, existing_tx.order_id)
                if existing_order:
                    return existing_order

        total_amount = 0.0
        order_items_to_create: List[OrderItem] = []

        for cart_item in items:
            query = db.query(FoodItem).filter(FoodItem.food_id == cart_item.food_id)
            if not is_sqlite:
                query = query.with_for_update()
            food = query.first()

            if not food:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Food item #{cart_item.food_id} was removed from the menu.",
                )
            if food.availability_status != "Available" or food.available_quantity <= 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"'{food.food_name}' is out of stock or unavailable.",
                )
            if cart_item.quantity > food.available_quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Insufficient stock for '{food.food_name}'. Only {food.available_quantity} left.",
                )

            food.available_quantity -= cart_item.quantity
            if food.available_quantity == 0:
                food.availability_status = "Out of Stock"
            food.updated_at = utc_now()

            unit_price = round(float(food.price), 2)
            subtotal = round(unit_price * cart_item.quantity, 2)
            total_amount = round(total_amount + subtotal, 2)

            order_items_to_create.append(
                OrderItem(
                    food_id=food.food_id,
                    food_name_snapshot=food.food_name,
                    category_snapshot=food.category,
                    quantity=cart_item.quantity,
                    unit_price=unit_price,
                    subtotal=subtotal,
                )
            )

        now = utc_now()
        temp_code = f"CB-TMP-{user.user_id}-{int(now.timestamp() * 1000)}"
        order = Order(
            order_code=temp_code,
            user_id=user.user_id,
            order_date=now,
            total_amount=total_amount,
            payment_method=payment_method,
            payment_status=payment_status,
            order_status="Pending",
            notes=notes.strip() if notes else None,
            updated_at=now,
        )
        db.add(order)
        db.flush()

        order.order_code = f"CB-{now.strftime('%y%m%d')}-{order.order_id:04d}"
        for oi in order_items_to_create:
            oi.order_id = order.order_id
            db.add(oi)

        payment = Payment(
            order_id=order.order_id,
            payment_method=payment_method,
            transaction_id=transaction_id,
            gateway_order_id=gateway_order_id,
            amount=total_amount,
            payment_status=payment_status,
            payment_date=now,
            verified_by=verified_by,
        )
        db.add(payment)

    return load_order_full(db, order.order_id)


def update_order_status_atomic(db: Session, order_id: int, new_status: str) -> Order:
    """Update order status and atomically restore stock if order is cancelled."""
    with atomic_transaction(db):
        query = db.query(Order).filter(Order.order_id == order_id)
        if not is_sqlite:
            query = query.with_for_update()
        order = query.first()

        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        if order.order_status in ("Cancelled", "Completed"):
            raise HTTPException(
                status_code=400,
                detail=f"Cannot change status of an order that is already {order.order_status}.",
            )

        if new_status == "Completed" and order.payment_status != "Paid":
            raise HTTPException(
                status_code=400,
                detail="Offline payment must be verified and marked Paid before completing the order.",
            )

        if new_status == "Cancelled":
            order_items = db.query(OrderItem).filter(OrderItem.order_id == order.order_id).all()
            for item in order_items:
                if item.food_id is not None:
                    food = db.query(FoodItem).filter(FoodItem.food_id == item.food_id).first()
                    if food:
                        food.available_quantity += item.quantity
                        if food.availability_status == "Out of Stock" and food.available_quantity > 0:
                            food.availability_status = "Available"
                        food.updated_at = utc_now()

            if order.payment_status == "Paid":
                order.payment_status = "Refunded"
                for p in order.payments:
                    p.payment_status = "Refunded"

        order.order_status = new_status
        order.updated_at = utc_now()

    return load_order_full(db, order_id)
