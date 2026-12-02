from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..models import Order, User
from ..schemas import OfflineOrderCreate, OrderOut, OrderStatusUpdateRequest
from ..security import get_current_user, require_admin, require_student
from ..services.order_service import (
    load_order_full,
    place_order_atomic,
    serialize_order,
    update_order_status_atomic,
)

router = APIRouter(prefix="/api/orders", tags=["Orders"])


@router.post("/offline", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_offline_order(
    payload: OfflineOrderCreate,
    db: Session = Depends(get_db),
    current_student: User = Depends(require_student),
):
    """Place a Pay-at-Canteen order with atomic stock deduction."""
    order = place_order_atomic(
        db=db,
        user=current_student,
        items=payload.items,
        payment_method="Pay at Canteen",
        payment_status="Unpaid",
        notes=payload.notes,
        transaction_id=None,
        gateway_order_id=None,
        verified_by=None,
    )
    return serialize_order(order)


@router.get("", response_model=List[OrderOut])
def list_orders(
    order_status: Optional[str] = Query(None),
    payment_method: Optional[str] = Query(None),
    payment_status: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Order).options(
        joinedload(Order.user),
        joinedload(Order.items),
        joinedload(Order.payments),
    )

    if current_user.role != "admin":
        query = query.filter(Order.user_id == current_user.user_id)

    if order_status and order_status != "All":
        query = query.filter(Order.order_status == order_status)
    if payment_method and payment_method != "All":
        query = query.filter(Order.payment_method == payment_method)
    if payment_status and payment_status != "All":
        query = query.filter(Order.payment_status == payment_status)
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.join(Order.user).filter(
            Order.order_code.ilike(term)
            | User.name.ilike(term)
            | User.register_number.ilike(term)
        )

    orders = query.order_by(Order.order_date.desc(), Order.order_id.desc()).all()
    return [serialize_order(o) for o in orders]


@router.get("/{order_id}", response_model=OrderOut)
def get_order_detail(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = load_order_full(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if current_user.role != "admin" and order.user_id != current_user.user_id:
        raise HTTPException(status_code=403, detail="You do not have access to this order.")
    return serialize_order(order)


@router.patch("/{order_id}/status", response_model=OrderOut)
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdateRequest,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    order = update_order_status_atomic(db, order_id, payload.order_status)
    return serialize_order(order)
