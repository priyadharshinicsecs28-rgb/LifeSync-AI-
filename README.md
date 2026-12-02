# LifeSync AI – Intelligent Routine Detection & Adaptive Life Planner

![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-8DB9E8?style=flat-square)
![TailwindCSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-EDE9FE?style=flat-square)
![Flask](https://img.shields.io/badge/Backend-Python%20Flask-E8F5EE?style=flat-square)
![SQLite](https://img.shields.io/badge/Database-SQLite-F3F8FC?style=flat-square)

---

## 1. 📖 Project Overview

**LifeSync AI** is a full-stack routine management and adaptive life-planning web application designed around a **Monday–Friday (5-day) workweek**. Users enter their recurring routines once, manage one-off tasks with deadlines, detect repeated activity patterns through rule-based analysis, and adaptively schedule or reschedule their week without time-slot conflicts.

---

## 2. 🎯 Problem Statement

Traditional calendar and to-do apps require users to manually re-enter recurring habits, lack conflict-aware rescheduling, and mix weekend rest days into workweek productivity metrics. Users need a calm, structured planner that:
- Eliminates repetitive daily routine entry.
- Enforces a healthy **Monday–Friday** scheduling boundary.
- Detects repeated behaviors from real activity history rather than relying on opaque predictions.
- Checks for time-slot overlaps before saving schedule changes.

---

## 3. 🚀 Main Objectives

- Allow users to enter initial routines once and persist them across weeks.
- Enforce **5-day scheduling (Monday–Friday)**—never auto-scheduling on weekends and requiring explicit user approval before moving missed Friday activities to Monday.
- Provide **rule-based routine detection** that calculates pattern confidence from repeated activities, weekdays, and time slots.
- Generate conflict-free schedules using preferred time, duration, priority, and available slots.
- Support flexible rescheduling (single occurrence or all future occurrences) with automatic conflict detection.
- Deliver weekday-only productivity analytics and customizable notification preferences.

---

## 4. ✨ Features

| Area | Implemented Capabilities |
| :--- | :--- |
| **Authentication** | User registration, login, JWT-based session authentication, and Werkzeug password hashing. |
| **Initial Routine Setup** | Multi-routine draft builder with Activity Name, Category, Preferred Weekday (Mon–Fri), Start Time, Duration, Priority, and Description, plus bulk save. |
| **5-Day Planners** | **Daily Planner** (single weekday focus + completion toggle) and **Weekly Planner** (5-column Monday–Friday grid). |
| **Routine Detection** | Rule-based analyzer grouping repeated activities, computing confidence scores from occurrence count, weekday consistency, and time consistency, with Accept / Reject actions. |
| **Adaptive Scheduling** | Places active routines and pending tasks into available `06:00–22:00` Monday–Friday slots sorted by priority and deadline, avoiding overlaps. |
| **Rescheduling** | Change weekday (Mon–Fri), start time, duration, or status (`Scheduled`, `Postponed`, `Skipped`, `Completed`), apply changes to future routine occurrences, and approve moving missed Friday items to Monday. |
| **Task Management** | Create, complete, and delete one-off tasks with priority, duration, and deadline. |
| **Notifications & Settings** | Notification history, mark-as-read, browser notification permission trigger, email reminder toggle, advance reminder minutes, quiet hours, and weekend pause. |
| **Productivity Analytics** | Weekday-only metrics (Completed, Missed, Weekly Completion %, Routine Consistency %) and Recharts bar chart comparing Planned vs. Completed vs. Missed. |

---

## 5. 🛠️ Technologies Used

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, React Router, Recharts, Lucide React |
| **Backend** | Python, Flask, Flask-CORS, PyJWT, Werkzeug |
| **Database** | SQLite (`backend/lifesync.db`) |

---

## 6. 🏗️ Frontend & Backend Architecture

### Frontend Architecture
- **Routing & Auth**: `BrowserRouter` in `frontend/src/App.jsx` wraps protected routes with `AuthProvider` (`frontend/src/context/AuthContext.jsx`), persisting JWT tokens in `localStorage`.
- **API Client**: `frontend/src/api/client.js` proxies `/api/*` requests to `http://127.0.0.1:5000` (configured in `frontend/vite.config.js`) and attaches `Authorization: Bearer <token>`.
- **UI Layout**: `frontend/src/components/AppShell.jsx` provides a responsive sidebar and header using the pastel palette (`#FFFFFF`, `#F3F8FC`, `#EDE9FE`, `#E8F5EE`, `#8DB9E8`, `#26354A`).

### Backend Architecture
- **REST API (`backend/app.py`)**: Exposes endpoints for `/api/health`, `/api/auth/*`, `/api/routines/*`, `/api/tasks/*`, `/api/schedule/*`, `/api/detection/*`, `/api/notifications/*`, `/api/analytics`, and `/api/settings`.
- **Authentication (`backend/auth.py`)**: Issues 7-day HS256 JWT tokens and enforces user-scoped data access via `@token_required`.
- **Scheduling & Detection (`backend/services.py`)**: Implements `generate_adaptive_schedule`, `find_conflicts`, `detect_routines_for_user`, and `seed_demo_data`.
- **Database (`backend/db.py`)**: Manages SQLite tables (`users`, `routines`, `tasks`, `schedule_items`, `routine_suggestions`, `notifications`, `user_settings`) with foreign-key constraints.

---

## 7. 📁 Project Folder Structure

```text
LifeSync-AI/
├── .gitignore
├── README.md
├── backend/
│   ├── app.py              # Flask REST API routes
│   ├── auth.py             # JWT & password hashing helpers
│   ├── db.py               # SQLite connection & schema initialization
│   ├── services.py         # Adaptive scheduling, conflict check & routine detection
│   └── requirements.txt    # Python dependencies
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js      # Vite + Tailwind + /api proxy config
    └── src/
        ├── App.jsx         # Router & protected routes
        ├── index.css       # Tailwind CSS & pastel theme styles
        ├── api/
        │   └── client.js   # Fetch wrapper with JWT header
        ├── context/
        │   └── AuthContext.jsx
        ├── components/
        │   └── AppShell.jsx
        └── pages/
            ├── Analytics.jsx
            ├── DailyPlanner.jsx
            ├── Dashboard.jsx
            ├── Login.jsx
            ├── MyRoutines.jsx
            ├── Notifications.jsx
            ├── Register.jsx
            ├── RescheduleManagement.jsx
            ├── RoutineDetection.jsx
            ├── RoutineSetup.jsx
            ├── Settings.jsx
            ├── TaskManagement.jsx
            └── WeeklyPlanner.jsx
```

---

## 8. 💻 Installation & Execution Instructions

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**
- **Python** (3.10+ recommended)

### 1. Start the Backend (Flask API)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt
.\venv\Scripts\python app.py
```
The Flask API will run at `http://127.0.0.1:5000` (health check: `GET /api/health`).

### 2. Start the Frontend (React + Vite)
Open a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`) and register a new account to begin.

---

## 9. 🔮 Future Enhancements

- Automated background email delivery via SMTP/SendGrid for scheduled reminders.
- Web Push / Service Worker support for offline browser notifications.
- Drag-and-drop time-block editing in the Weekly Planner.
- Exportable weekly productivity reports (CSV / PDF).
