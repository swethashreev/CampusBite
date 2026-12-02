# CampusBite – College Canteen Pre-Order System

A full-stack college canteen pre-ordering **web application** built with **React + Tailwind CSS** (`frontend/`) and **FastAPI + SQLAlchemy** (`backend/`).

## Demo Credentials

| Role | Register Number / ID | Password |
| :--- | :--- | :--- |
| **Student** | `22CS101` (or `22CS102`, `23EC205`, `21ME044`) | `Student@123` |
| **Admin** | `ADMIN001` | `Admin@123` |

## Running the Web App

### Option 1: One-Click Launcher
Double-click **`Launch_CampusBite.bat`** in the project root to start the backend + web server and open `http://127.0.0.1:8000` automatically.

### Option 2: Manual Commands

**Production-Served Web App (Single Server on `http://127.0.0.1:8000`):**
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**Development Mode (Hot Reload on `http://localhost:5173`):**
1. Backend (`http://127.0.0.1:8000`):
   ```powershell
   cd backend
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```
2. Frontend (`http://localhost:5173`):
   ```powershell
   cd frontend
   npm run dev
   ```

### Using MySQL (Optional)
1. Run `backend/schema_mysql.sql` on your MySQL server.
2. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL=mysql+pymysql://user:password@localhost:3306/campusbite`.
3. Optionally configure `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` for Razorpay Test Mode API orders (built-in test checkout simulator runs automatically if omitted).
