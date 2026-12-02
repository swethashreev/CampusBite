from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from .database import Base


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "Users"

    user_id = Column(Integer, primary_key=True, autoincrement=True)
    register_number = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="student")
    department = Column(String(100), nullable=True)
    year = Column(String(30), nullable=True)
    email = Column(String(150), unique=True, nullable=False)
    phone = Column(String(25), nullable=True)

    is_active = Column(Boolean, nullable=False, default=True)
    notify_order_updates = Column(Boolean, nullable=False, default=True)
    notify_ready_alert = Column(Boolean, nullable=False, default=True)
    notify_promos = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=utc_now)

    orders = relationship("Order", back_populates="user", cascade="all, delete-orphan")


class FoodItem(Base):
    __tablename__ = "Food_Items"

    food_id = Column(Integer, primary_key=True, autoincrement=True)
    food_name = Column(String(120), nullable=False)
    description = Column(Text, nullable=True)
    image = Column(String(500), nullable=True)
    category = Column(String(60), nullable=False, index=True)
    price = Column(Float, nullable=False)
    available_quantity = Column(Integer, nullable=False, default=0)
    availability_status = Column(String(30), nullable=False, default="Available")
    created_at = Column(DateTime, nullable=False, default=utc_now)
    updated_at = Column(DateTime, nullable=False, default=utc_now, onupdate=utc_now)

    order_items = relationship("OrderItem", back_populates="food")


class Order(Base):
    __tablename__ = "Orders"

    order_id = Column(Integer, primary_key=True, autoincrement=True)
    order_code = Column(String(40), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("Users.user_id", ondelete="RESTRICT"), nullable=False, index=True)
    order_date = Column(DateTime, nullable=False, default=utc_now)
    total_amount = Column(Float, nullable=False)
    payment_method = Column(String(40), nullable=False)  # 'Online Payment' | 'Pay at Canteen'
    payment_status = Column(String(30), nullable=False, default="Unpaid")  # 'Paid' | 'Unpaid' | 'Pending' | 'Failed' | 'Refunded'
    order_status = Column(String(30), nullable=False, default="Pending")  # 'Pending' | 'Accepted' | 'Preparing' | 'Ready for Pickup' | 'Completed' | 'Cancelled'
    notes = Column(String(300), nullable=True)
    updated_at = Column(DateTime, nullable=False, default=utc_now, onupdate=utc_now)

    user = relationship("User", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "Order_Items"

    order_item_id = Column(Integer, primary_key=True, autoincrement=True)
    order_id = Column(Integer, ForeignKey("Orders.order_id", ondelete="CASCADE"), nullable=False, index=True)
    food_id = Column(Integer, ForeignKey("Food_Items.food_id", ondelete="SET NULL"), nullable=True)
    food_name_snapshot = Column(String(120), nullable=False)
    category_snapshot = Column(String(60), nullable=True)
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Float, nullable=False)
    subtotal = Column(Float, nullable=False)

    order = relationship("Order", back_populates="items")
    food = relationship("FoodItem", back_populates="order_items")


class Payment(Base):
    __tablename__ = "Payments"

    payment_id = Column(Integer, primary_key=True, autoincrement=True)
    order_id = Column(Integer, ForeignKey("Orders.order_id", ondelete="CASCADE"), nullable=False, index=True)
    payment_method = Column(String(40), nullable=False)
    transaction_id = Column(String(120), nullable=True, index=True)
    gateway_order_id = Column(String(120), nullable=True, index=True)
    amount = Column(Float, nullable=False)
    payment_status = Column(String(30), nullable=False, default="Unpaid")
    payment_date = Column(DateTime, nullable=False, default=utc_now)
    verified_by = Column(String(100), nullable=True)

    order = relationship("Order", back_populates="payments")
