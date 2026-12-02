from datetime import datetime
from typing import List, Optional, Literal
from pydantic import BaseModel, Field, field_validator


# --- Auth & User Schemas ---
class LoginRequest(BaseModel):
    register_number: str = Field(..., min_length=2, max_length=50)
    password: str = Field(..., min_length=1, max_length=128)


class ForgotPasswordRequest(BaseModel):
    register_number: str = Field(..., min_length=2, max_length=50)
    email: str = Field(..., min_length=3, max_length=150)


class ResetPasswordRequest(BaseModel):
    reset_token: str = Field(..., min_length=10)
    new_password: str = Field(..., min_length=6, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=6, max_length=128)


class UserOut(BaseModel):
    user_id: int
    register_number: str
    name: str
    role: str
    department: Optional[str] = None
    year: Optional[str] = None
    email: str
    phone: Optional[str] = None
    is_active: bool
    notify_order_updates: bool
    notify_ready_alert: bool
    notify_promos: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=120)
    department: Optional[str] = Field(None, max_length=100)
    year: Optional[str] = Field(None, max_length=30)
    email: Optional[str] = Field(None, min_length=4, max_length=150)
    phone: Optional[str] = Field(None, max_length=25)
    notify_order_updates: Optional[bool] = None
    notify_ready_alert: Optional[bool] = None
    notify_promos: Optional[bool] = None


class AdminStudentCreate(BaseModel):
    register_number: str = Field(..., min_length=3, max_length=50)
    name: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=6, max_length=128)
    department: str = Field(..., min_length=2, max_length=100)
    year: str = Field(..., min_length=1, max_length=30)
    email: str = Field(..., min_length=4, max_length=150)
    phone: Optional[str] = Field(None, max_length=25)


class AdminStudentUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=120)
    department: Optional[str] = Field(None, max_length=100)
    year: Optional[str] = Field(None, max_length=30)
    email: Optional[str] = Field(None, min_length=4, max_length=150)
    phone: Optional[str] = Field(None, max_length=25)
    is_active: Optional[bool] = None
    new_password: Optional[str] = Field(None, min_length=6, max_length=128)


class StudentSummaryOut(UserOut):
    total_orders: int = 0
    total_spent: float = 0.0


# --- Food Schemas ---
VALID_CATEGORIES = ("Breakfast", "Lunch", "Snacks", "Beverages", "Desserts", "Combos")
VALID_AVAILABILITY = ("Available", "Out of Stock", "Unavailable")


class FoodOut(BaseModel):
    food_id: int
    food_name: str
    description: Optional[str] = None
    image: Optional[str] = None
    category: str
    price: float
    available_quantity: int
    availability_status: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class StockAdjustRequest(BaseModel):
    delta: Optional[int] = None
    available_quantity: Optional[int] = Field(None, ge=0, le=10000)
    availability_status: Optional[Literal["Available", "Out of Stock", "Unavailable"]] = None


# --- Order & Payment Schemas ---
class CartItemIn(BaseModel):
    food_id: int = Field(..., gt=0)
    quantity: int = Field(..., gt=0, le=50)


class OfflineOrderCreate(BaseModel):
    items: List[CartItemIn] = Field(..., min_length=1)
    notes: Optional[str] = Field(None, max_length=300)

    @field_validator("items")
    @classmethod
    def check_unique_items(cls, v):
        ids = [i.food_id for i in v]
        if len(ids) != len(set(ids)):
            raise ValueError("Duplicate food_id entries in cart; combine quantities instead.")
        return v


class RazorpayOrderInitRequest(BaseModel):
    items: List[CartItemIn] = Field(..., min_length=1)

    @field_validator("items")
    @classmethod
    def check_unique_items(cls, v):
        ids = [i.food_id for i in v]
        if len(ids) != len(set(ids)):
            raise ValueError("Duplicate food_id entries in cart.")
        return v


class RazorpayVerifyRequest(BaseModel):
    gateway_order_id: str = Field(..., min_length=5, max_length=120)
    razorpay_payment_id: str = Field(..., min_length=5, max_length=120)
    razorpay_signature: Optional[str] = Field(None, max_length=256)
    payment_channel: Optional[str] = Field("UPI / Razorpay Test", max_length=80)
    items: List[CartItemIn] = Field(..., min_length=1)
    notes: Optional[str] = Field(None, max_length=300)


class OrderStatusUpdateRequest(BaseModel):
    order_status: Literal[
        "Pending",
        "Accepted",
        "Preparing",
        "Ready for Pickup",
        "Completed",
        "Cancelled",
    ]


class OfflinePaymentConfirmRequest(BaseModel):
    staff_confirmed: bool
    receipt_note: Optional[str] = Field(None, max_length=100)


class OrderItemOut(BaseModel):
    order_item_id: int
    food_id: Optional[int] = None
    food_name: str
    category: Optional[str] = None
    quantity: int
    unit_price: float
    subtotal: float


class PaymentOut(BaseModel):
    payment_id: int
    order_id: int
    payment_method: str
    transaction_id: Optional[str] = None
    gateway_order_id: Optional[str] = None
    amount: float
    payment_status: str
    payment_date: datetime
    verified_by: Optional[str] = None

    model_config = {"from_attributes": True}


class OrderOut(BaseModel):
    order_id: int
    order_code: str
    user_id: int
    student_name: str
    student_register_number: str
    student_department: Optional[str] = None
    student_year: Optional[str] = None
    student_phone: Optional[str] = None
    student_email: str
    order_date: datetime
    total_amount: float
    payment_method: str
    payment_status: str
    order_status: str
    notes: Optional[str] = None
    updated_at: datetime
    items: List[OrderItemOut]
    payment: Optional[PaymentOut] = None
