from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..models import FoodItem, Order, OrderItem, User
from ..schemas import (
    AdminStudentCreate,
    AdminStudentUpdate,
    OrderOut,
    ProfileUpdateRequest,
    StudentSummaryOut,
    UserOut,
)
from ..security import get_current_user, hash_password, require_admin
from ..services.order_service import serialize_order

router = APIRouter(prefix="/api", tags=["Users & Admin Analytics"])


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


@router.put("/users/me", response_model=UserOut)
def update_my_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.email is not None:
        new_email = payload.email.strip().lower()
        conflict = (
            db.query(User)
            .filter(func.lower(User.email) == new_email, User.user_id != current_user.user_id)
            .first()
        )
        if conflict:
            raise HTTPException(status_code=400, detail="Email address is already in use.")
        current_user.email = new_email

    if payload.name is not None:
        current_user.name = payload.name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip()
    if payload.department is not None and current_user.role == "admin":
        current_user.department = payload.department.strip()
    elif payload.department is not None and current_user.role == "student":
        current_user.department = payload.department.strip()
    if payload.year is not None and current_user.role == "student":
        current_user.year = payload.year.strip()
    if payload.notify_order_updates is not None:
        current_user.notify_order_updates = payload.notify_order_updates
    if payload.notify_ready_alert is not None:
        current_user.notify_ready_alert = payload.notify_ready_alert
    if payload.notify_promos is not None:
        current_user.notify_promos = payload.notify_promos

    db.commit()
    db.refresh(current_user)
    return UserOut.model_validate(current_user)


@router.get("/admin/students", response_model=List[StudentSummaryOut])
def list_students(
    search: Optional[str] = Query(None, max_length=100),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    query = db.query(User).filter(User.role == "student")
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            User.register_number.ilike(term)
            | User.name.ilike(term)
            | User.department.ilike(term)
            | User.email.ilike(term)
        )
    students = query.order_by(User.register_number.asc()).all()

    # Aggregate order counts & totals in a single query
    stats_rows = (
        db.query(
            Order.user_id,
            func.count(Order.order_id).label("total_orders"),
            func.coalesce(func.sum(Order.total_amount), 0.0).label("total_spent"),
        )
        .filter(Order.order_status != "Cancelled")
        .group_by(Order.user_id)
        .all()
    )
    stats_map = {
        row.user_id: (int(row.total_orders), round(float(row.total_spent), 2))
        for row in stats_rows
    }

    results: List[StudentSummaryOut] = []
    for s in students:
        total_orders, total_spent = stats_map.get(s.user_id, (0, 0.0))
        base = UserOut.model_validate(s).model_dump()
        results.append(
            StudentSummaryOut(**base, total_orders=total_orders, total_spent=total_spent)
        )
    return results


@router.post("/admin/students", response_model=StudentSummaryOut, status_code=status.HTTP_201_CREATED)
def create_student(
    payload: AdminStudentCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    reg = payload.register_number.strip().upper()
    email = payload.email.strip().lower()

    if db.query(User).filter(func.lower(User.register_number) == reg.lower()).first():
        raise HTTPException(status_code=400, detail="Register number already exists.")
    if db.query(User).filter(func.lower(User.email) == email).first():
        raise HTTPException(status_code=400, detail="Email address already exists.")

    student = User(
        register_number=reg,
        name=payload.name.strip(),
        password_hash=hash_password(payload.password),
        role="student",
        department=payload.department.strip(),
        year=payload.year.strip(),
        email=email,
        phone=payload.phone.strip() if payload.phone else None,
        is_active=True,
        created_at=utc_now(),
    )
    db.add(student)
    db.commit()
    db.refresh(student)
    base = UserOut.model_validate(student).model_dump()
    return StudentSummaryOut(**base, total_orders=0, total_spent=0.0)


@router.put("/admin/students/{user_id}", response_model=StudentSummaryOut)
def update_student(
    user_id: int,
    payload: AdminStudentUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    student = db.query(User).filter(User.user_id == user_id, User.role == "student").first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")

    if payload.email is not None:
        new_email = payload.email.strip().lower()
        conflict = (
            db.query(User)
            .filter(func.lower(User.email) == new_email, User.user_id != user_id)
            .first()
        )
        if conflict:
            raise HTTPException(status_code=400, detail="Email already in use.")
        student.email = new_email

    if payload.name is not None:
        student.name = payload.name.strip()
    if payload.department is not None:
        student.department = payload.department.strip()
    if payload.year is not None:
        student.year = payload.year.strip()
    if payload.phone is not None:
        student.phone = payload.phone.strip()
    if payload.is_active is not None:
        student.is_active = payload.is_active
    if payload.new_password:
        student.password_hash = hash_password(payload.new_password)

    db.commit()
    db.refresh(student)

    order_stats = (
        db.query(
            func.count(Order.order_id),
            func.coalesce(func.sum(Order.total_amount), 0.0),
        )
        .filter(Order.user_id == user_id, Order.order_status != "Cancelled")
        .first()
    )
    base = UserOut.model_validate(student).model_dump()
    return StudentSummaryOut(
        **base,
        total_orders=int(order_stats[0] or 0),
        total_spent=round(float(order_stats[1] or 0.0), 2),
    )


@router.get("/admin/students/{user_id}/orders", response_model=List[OrderOut])
def get_student_orders(
    user_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    student = db.query(User).filter(User.user_id == user_id, User.role == "student").first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")
    orders = (
        db.query(Order)
        .options(joinedload(Order.user), joinedload(Order.items), joinedload(Order.payments))
        .filter(Order.user_id == user_id)
        .order_by(Order.order_date.desc())
        .all()
    )
    return [serialize_order(o) for o in orders]


@router.get("/admin/stats")
def get_admin_dashboard_stats(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    """Aggregate KPIs and chart data for Admin Dashboard."""
    orders = db.query(Order).all()
    foods = db.query(FoodItem).all()
    total_students = db.query(func.count(User.user_id)).filter(User.role == "student").scalar() or 0

    active_orders = [o for o in orders if o.order_status != "Cancelled"]
    total_revenue = round(sum(float(o.total_amount) for o in active_orders if o.payment_status == "Paid"), 2)
    unpaid_offline_amount = round(
        sum(float(o.total_amount) for o in active_orders if o.payment_method == "Pay at Canteen" and o.payment_status == "Unpaid"),
        2,
    )
    unpaid_offline_count = sum(
        1 for o in active_orders if o.payment_method == "Pay at Canteen" and o.payment_status == "Unpaid"
    )

    status_counts = {
        "Pending": 0,
        "Accepted": 0,
        "Preparing": 0,
        "Ready for Pickup": 0,
        "Completed": 0,
        "Cancelled": 0,
    }
    for o in orders:
        if o.order_status in status_counts:
            status_counts[o.order_status] += 1

    # Category revenue & stock breakdown
    category_stock = {}
    for f in foods:
        entry = category_stock.setdefault(f.category, {"category": f.category, "items": 0, "total_stock": 0, "out_of_stock": 0})
        entry["items"] += 1
        entry["total_stock"] += int(f.available_quantity)
        if f.available_quantity == 0 or f.availability_status != "Available":
            entry["out_of_stock"] += 1

    # Top selling items
    top_items_rows = (
        db.query(
            OrderItem.food_name_snapshot,
            func.sum(OrderItem.quantity).label("units_sold"),
            func.sum(OrderItem.subtotal).label("revenue"),
        )
        .join(Order, Order.order_id == OrderItem.order_id)
        .filter(Order.order_status != "Cancelled")
        .group_by(OrderItem.food_name_snapshot)
        .order_by(func.sum(OrderItem.quantity).desc())
        .limit(5)
        .all()
    )

    # Last 7 days revenue trend
    today = utc_now().date()
    daily_trend = []
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        day_orders = [o for o in active_orders if o.order_date.date() == d]
        daily_trend.append({
            "date": d.strftime("%b %d"),
            "orders": len(day_orders),
            "revenue": round(sum(float(o.total_amount) for o in day_orders), 2),
        })

    return {
        "total_orders": len(orders),
        "pending_orders": status_counts["Pending"],
        "in_progress_orders": status_counts["Accepted"] + status_counts["Preparing"],
        "ready_orders": status_counts["Ready for Pickup"],
        "completed_orders": status_counts["Completed"],
        "total_revenue": total_revenue,
        "unpaid_offline_amount": unpaid_offline_amount,
        "unpaid_offline_count": unpaid_offline_count,
        "total_students": total_students,
        "total_menu_items": len(foods),
        "low_stock_items": sum(1 for f in foods if 0 < f.available_quantity <= 5),
        "out_of_stock_items": sum(1 for f in foods if f.available_quantity == 0 or f.availability_status != "Available"),
        "status_breakdown": [{"status": k, "count": v} for k, v in status_counts.items()],
        "category_breakdown": list(category_stock.values()),
        "top_items": [
            {
                "name": row.food_name_snapshot,
                "units_sold": int(row.units_sold or 0),
                "revenue": round(float(row.revenue or 0.0), 2),
            }
            for row in top_items_rows
        ],
        "daily_trend": daily_trend,
    }
