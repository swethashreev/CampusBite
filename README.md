# CampusBite – College Canteen Pre-Order System (Web & Mobile Apps)

A full-stack college canteen pre-ordering system with:
- **Backend API & Database:** FastAPI + SQLAlchemy (`backend/`) with SQLite out-of-the-box and MySQL DDL (`backend/schema_mysql.sql`).
- **Web App + PWA:** React + Tailwind CSS (`frontend/`), served directly by FastAPI on `http://127.0.0.1:8000`.
- **Native Flutter Mobile App:** Dart/Flutter (`mobile_app/`) implementing Student & Admin dashboards, Cart & Checkout, Razorpay Test Mode, Digital Bills, Inventory, and Student Management.
- **Capacitor Android Wrapper:** Optional web-wrapped Android project in `frontend/android/`.

## Demo Credentials

| Role | Register Number / ID | Password |
| :--- | :--- | :--- |
| **Student** | `22CS101` (or `22CS102`, `23EC205`, `21ME044`) | `Student@123` |
| **Admin** | `ADMIN001` | `Admin@123` |

## 1. Start the Backend Server

Double-click **`Launch_CampusBite.bat`** in the project root, or run:

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## 2. Run / Install the Native Flutter Mobile App (`mobile_app/`)

- Pre-built Flutter APK: **`CampusBite_Flutter.apk`** (and `mobile_app/build/app/outputs/flutter-apk/app-debug.apk`).
- **Server Connection:**
  - **Android Emulator:** Connects to `http://10.0.2.2:8000` automatically.
  - **Physical Phone on Wi-Fi:** Tap **Configure** at the bottom of the Login screen and set your PC's Wi-Fi IP (e.g., `http://192.168.0.105:8000`).

To run or rebuild the Flutter app:
```powershell
cd mobile_app
$env:JAVA_HOME = "C:\Program Files\Java\jdk-26.0.2"
flutter test
flutter build apk --debug
```
