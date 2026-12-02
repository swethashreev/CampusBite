from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from .models import FoodItem, Order, OrderItem, Payment, User
from .security import hash_password


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def seed_database(db: Session) -> None:
    """Populate initial demo users, food menu items, and sample orders if DB is empty."""
    if db.query(User).first() is not None:
        return

    now = utc_now()

    admin = User(
        register_number="ADMIN001",
        name="Rajeshwari Iyer",
        password_hash=hash_password("Admin@123"),
        role="admin",
        department="Canteen Operations",
        year="Staff",
        email="canteen.admin@campusbite.edu",
        phone="+91 98400 11001",
        is_active=True,
        created_at=now - timedelta(days=60),
    )

    students = [
        User(
            register_number="22CS101",
            name="Aarav Sharma",
            password_hash=hash_password("Student@123"),
            role="student",
            department="Computer Science",
            year="3rd Year",
            email="aarav.22cs101@campusbite.edu",
            phone="+91 98765 43210",
            is_active=True,
            created_at=now - timedelta(days=45),
        ),
        User(
            register_number="22CS102",
            name="Priya Nair",
            password_hash=hash_password("Student@123"),
            role="student",
            department="Computer Science",
            year="3rd Year",
            email="priya.22cs102@campusbite.edu",
            phone="+91 98765 43211",
            is_active=True,
            created_at=now - timedelta(days=40),
        ),
        User(
            register_number="23EC205",
            name="Rohan Verma",
            password_hash=hash_password("Student@123"),
            role="student",
            department="Electronics & Comm",
            year="2nd Year",
            email="rohan.23ec205@campusbite.edu",
            phone="+91 98765 43212",
            is_active=True,
            created_at=now - timedelta(days=30),
        ),
        User(
            register_number="21ME044",
            name="Ananya Patel",
            password_hash=hash_password("Student@123"),
            role="student",
            department="Mechanical Engineering",
            year="4th Year",
            email="ananya.21me044@campusbite.edu",
            phone="+91 98765 43213",
            is_active=True,
            created_at=now - timedelta(days=25),
        ),
    ]

    db.add(admin)
    db.add_all(students)
    db.flush()

    foods = [
        FoodItem(
            food_name="Crispy Masala Dosa",
            description="Golden roasted dosa stuffed with spiced potato masala, served with fresh coconut chutney and piping hot sambar.",
            image="/uploads/foods/masala_dosa.jpg",
            category="Breakfast",
            price=55.0,
            available_quantity=24,
            availability_status="Available",
            created_at=now - timedelta(days=20),
            updated_at=now,
        ),
        FoodItem(
            food_name="Idli & Medu Vada Combo",
            description="Three fluffy steamed idlis paired with crispy medu vada, sambar, and two chutneys.",
            image="/uploads/foods/idli_vada.jpg",
            category="Breakfast",
            price=45.0,
            available_quantity=18,
            availability_status="Available",
            created_at=now - timedelta(days=20),
            updated_at=now,
        ),
        FoodItem(
            food_name="Hyderabadi Veg Dum Biryani",
            description="Fragrant basmati rice slow-cooked with seasonal vegetables, saffron, fried onions, and cool cucumber raita.",
            image="/uploads/foods/veg_biryani.jpg",
            category="Lunch",
            price=110.0,
            available_quantity=15,
            availability_status="Available",
            created_at=now - timedelta(days=20),
            updated_at=now,
        ),
        FoodItem(
            food_name="Campus Special Paneer Thali",
            description="Complete meal platter with paneer butter masala, yellow dal tadka, steamed rice, two butter rotis, salad, and gulab jamun.",
            image="/uploads/foods/paneer_thali.jpg",
            category="Lunch",
            price=135.0,
            available_quantity=4,
            availability_status="Available",
            created_at=now - timedelta(days=20),
            updated_at=now,
        ),
        FoodItem(
            food_name="Punjabi Samosa Plate (2 Pcs)",
            description="Flaky golden pastries filled with spiced potatoes and green peas, served with mint and tamarind chutneys.",
            image="/uploads/foods/samosa_plate.jpg",
            category="Snacks",
            price=30.0,
            available_quantity=32,
            availability_status="Available",
            created_at=now - timedelta(days=20),
            updated_at=now,
        ),
        FoodItem(
            food_name="Grilled Veg Club Sandwich",
            description="Triple-layer toasted bread loaded with melted cheddar, crisp veggies, and herb mayo.",
            image="/uploads/foods/cheese_sandwich.jpg",
            category="Snacks",
            price=70.0,
            available_quantity=0,
            availability_status="Out of Stock",
            created_at=now - timedelta(days=20),
            updated_at=now,
        ),
        FoodItem(
            food_name="Classic Iced Cold Coffee",
            description="Chilled creamy espresso blend topped with whipped cream and rich cocoa drizzle.",
            image="/uploads/foods/cold_coffee.jpg",
            category="Beverages",
            price=60.0,
            available_quantity=22,
            availability_status="Available",
            created_at=now - timedelta(days=20),
            updated_at=now,
        ),
        FoodItem(
            food_name="Kulhad Masala Chai",
            description="Freshly brewed Assam tea infused with crushed cardamom, ginger, and cinnamon in a traditional clay cup.",
            image="/uploads/foods/masala_chai.jpg",
            category="Beverages",
            price=20.0,
            available_quantity=40,
            availability_status="Available",
            created_at=now - timedelta(days=20),
            updated_at=now,
        ),
    ]

    db.add_all(foods)
    db.flush()

    # Sample orders across recent days so charts & history look realistic immediately
    sample_orders = [
        {
            "user": students[0],
            "offset_hours": 50,
            "payment_method": "Online Payment",
            "payment_status": "Paid",
            "order_status": "Completed",
            "tx": "pay_rzp_test_910283a1",
            "gw": "order_rzp_test_910283",
            "verifier": "Razorpay Test Mode (UPI)",
            "items": [(foods[0], 1), (foods[7], 2)],
            "notes": "Extra coconut chutney please.",
        },
        {
            "user": students[1],
            "offset_hours": 28,
            "payment_method": "Pay at Canteen",
            "payment_status": "Paid",
            "order_status": "Completed",
            "tx": "CASH-SEED-0002",
            "gw": None,
            "verifier": "Staff Confirmed (ADMIN001)",
            "items": [(foods[2], 1), (foods[6], 1)],
            "notes": None,
        },
        {
            "user": students[2],
            "offset_hours": 18,
            "payment_method": "Online Payment",
            "payment_status": "Paid",
            "order_status": "Completed",
            "tx": "pay_rzp_test_841209b4",
            "gw": "order_rzp_test_841209",
            "verifier": "Razorpay Test Mode (Card)",
            "items": [(foods[3], 1), (foods[4], 2)],
            "notes": None,
        },
        {
            "user": students[0],
            "offset_hours": 2,
            "payment_method": "Online Payment",
            "payment_status": "Paid",
            "order_status": "Ready for Pickup",
            "tx": "pay_rzp_test_774120c9",
            "gw": "order_rzp_test_774120",
            "verifier": "Razorpay Test Mode (UPI)",
            "items": [(foods[2], 1), (foods[6], 1)],
            "notes": "Less ice in cold coffee.",
        },
        {
            "user": students[0],
            "offset_hours": 0.4,
            "payment_method": "Pay at Canteen",
            "payment_status": "Unpaid",
            "order_status": "Pending",
            "tx": None,
            "gw": None,
            "verifier": None,
            "items": [(foods[4], 2), (foods[7], 1)],
            "notes": "Collecting between 1:15 PM lecture break.",
        },
        {
            "user": students[3],
            "offset_hours": 0.2,
            "payment_method": "Pay at Canteen",
            "payment_status": "Unpaid",
            "order_status": "Preparing",
            "tx": None,
            "gw": None,
            "verifier": None,
            "items": [(foods[1], 2), (foods[7], 2)],
            "notes": None,
        },
    ]

    for idx, spec in enumerate(sample_orders, start=1):
        order_time = now - timedelta(hours=spec["offset_hours"])
        total = round(sum(float(f.price) * qty for f, qty in spec["items"]), 2)
        order = Order(
            order_code=f"CB-{order_time.strftime('%y%m%d')}-{idx:04d}",
            user_id=spec["user"].user_id,
            order_date=order_time,
            total_amount=total,
            payment_method=spec["payment_method"],
            payment_status=spec["payment_status"],
            order_status=spec["order_status"],
            notes=spec["notes"],
            updated_at=order_time,
        )
        db.add(order)
        db.flush()

        for food, qty in spec["items"]:
            db.add(
                OrderItem(
                    order_id=order.order_id,
                    food_id=food.food_id,
                    food_name_snapshot=food.food_name,
                    category_snapshot=food.category,
                    quantity=qty,
                    unit_price=float(food.price),
                    subtotal=round(float(food.price) * qty, 2),
                )
            )

        db.add(
            Payment(
                order_id=order.order_id,
                payment_method=spec["payment_method"],
                transaction_id=spec["tx"],
                gateway_order_id=spec["gw"],
                amount=total,
                payment_status=spec["payment_status"],
                payment_date=order_time,
                verified_by=spec["verifier"],
            )
        )

    db.commit()
