import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from ..config import FOOD_UPLOAD_DIR
from ..database import get_db
from ..models import FoodItem, User
from ..schemas import FoodOut, StockAdjustRequest, VALID_AVAILABILITY, VALID_CATEGORIES
from ..security import get_current_user, require_admin

router = APIRouter(prefix="/api/foods", tags=["Food & Inventory"])

ALLOWED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


async def save_uploaded_food_image(image_file: UploadFile) -> str:
    ext = Path(image_file.filename or "").suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Allowed: JPG, PNG, WEBP, GIF.",
        )
    data = await image_file.read()
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image size must be 5 MB or less.",
        )
    filename = f"{uuid.uuid4().hex}{ext}"
    dest = FOOD_UPLOAD_DIR / filename
    dest.write_bytes(data)
    return f"/uploads/foods/{filename}"


def resolve_availability(qty: int, requested_status: Optional[str]) -> str:
    if qty <= 0:
        return "Out of Stock"
    if requested_status in VALID_AVAILABILITY:
        if requested_status == "Out of Stock":
            return "Available"
        return requested_status
    return "Available"


@router.get("", response_model=List[FoodOut])
def list_foods(
    search: Optional[str] = Query(None, max_length=100),
    category: Optional[str] = Query(None, max_length=60),
    include_unavailable: bool = Query(True),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    query = db.query(FoodItem)
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            FoodItem.food_name.ilike(term) | FoodItem.description.ilike(term)
        )
    if category and category.strip() and category.strip().lower() != "all":
        query = query.filter(FoodItem.category == category.strip())
    if not include_unavailable:
        query = query.filter(FoodItem.availability_status == "Available", FoodItem.available_quantity > 0)

    foods = query.order_by(FoodItem.category.asc(), FoodItem.food_name.asc()).all()
    return [FoodOut.model_validate(f) for f in foods]


@router.get("/{food_id}", response_model=FoodOut)
def get_food(
    food_id: int,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    food = db.query(FoodItem).filter(FoodItem.food_id == food_id).first()
    if not food:
        raise HTTPException(status_code=404, detail="Food item not found.")
    return FoodOut.model_validate(food)


@router.post("", response_model=FoodOut, status_code=status.HTTP_201_CREATED)
async def create_food(
    food_name: str = Form(..., min_length=2, max_length=120),
    description: str = Form("", max_length=500),
    category: str = Form(...),
    price: float = Form(..., gt=0, le=50000),
    available_quantity: int = Form(..., ge=0, le=10000),
    availability_status: str = Form("Available"),
    image_url: Optional[str] = Form(None),
    image_file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    if category not in VALID_CATEGORIES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid category. Choose from: {', '.join(VALID_CATEGORIES)}",
        )

    image_path = image_url.strip() if image_url and image_url.strip() else None
    if image_file and image_file.filename:
        image_path = await save_uploaded_food_image(image_file)

    resolved_status = resolve_availability(available_quantity, availability_status)
    now = utc_now()
    food = FoodItem(
        food_name=food_name.strip(),
        description=description.strip() if description else "",
        image=image_path,
        category=category,
        price=round(float(price), 2),
        available_quantity=available_quantity,
        availability_status=resolved_status,
        created_at=now,
        updated_at=now,
    )
    db.add(food)
    db.commit()
    db.refresh(food)
    return FoodOut.model_validate(food)


@router.put("/{food_id}", response_model=FoodOut)
async def update_food(
    food_id: int,
    food_name: str = Form(..., min_length=2, max_length=120),
    description: str = Form("", max_length=500),
    category: str = Form(...),
    price: float = Form(..., gt=0, le=50000),
    available_quantity: int = Form(..., ge=0, le=10000),
    availability_status: str = Form("Available"),
    image_url: Optional[str] = Form(None),
    image_file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    food = db.query(FoodItem).filter(FoodItem.food_id == food_id).first()
    if not food:
        raise HTTPException(status_code=404, detail="Food item not found.")

    if category not in VALID_CATEGORIES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid category. Choose from: {', '.join(VALID_CATEGORIES)}",
        )

    if image_file and image_file.filename:
        food.image = await save_uploaded_food_image(image_file)
    elif image_url is not None and image_url.strip():
        food.image = image_url.strip()

    food.food_name = food_name.strip()
    food.description = description.strip() if description else ""
    food.category = category
    food.price = round(float(price), 2)
    food.available_quantity = available_quantity
    food.availability_status = resolve_availability(available_quantity, availability_status)
    food.updated_at = utc_now()

    db.commit()
    db.refresh(food)
    return FoodOut.model_validate(food)


@router.patch("/{food_id}/stock", response_model=FoodOut)
def adjust_stock(
    food_id: int,
    payload: StockAdjustRequest,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    food = db.query(FoodItem).filter(FoodItem.food_id == food_id).first()
    if not food:
        raise HTTPException(status_code=404, detail="Food item not found.")

    if payload.available_quantity is not None:
        new_qty = payload.available_quantity
    elif payload.delta is not None:
        new_qty = max(0, food.available_quantity + payload.delta)
    else:
        new_qty = food.available_quantity

    food.available_quantity = new_qty

    if new_qty == 0:
        food.availability_status = "Out of Stock"
    elif payload.availability_status is not None:
        if payload.availability_status == "Out of Stock" and new_qty > 0:
            food.availability_status = "Available"
        else:
            food.availability_status = payload.availability_status
    elif food.availability_status == "Out of Stock" and new_qty > 0:
        food.availability_status = "Available"

    food.updated_at = utc_now()
    db.commit()
    db.refresh(food)
    return FoodOut.model_validate(food)


@router.delete("/{food_id}")
def delete_food(
    food_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    food = db.query(FoodItem).filter(FoodItem.food_id == food_id).first()
    if not food:
        raise HTTPException(status_code=404, detail="Food item not found.")

    db.delete(food)
    db.commit()
    return {"message": f"'{food.food_name}' permanently deleted from the menu."}
