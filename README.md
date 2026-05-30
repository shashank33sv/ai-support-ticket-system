# ⚡ SupportAI: Intelligent Support Ticket System

A premium, full-stack support ticket system featuring AI-powered triage and real-time analytics.

## 🚀 Stack

- **Backend**: Django 4.2 + Django REST Framework + SQLite
- **Frontend**: React 18 + Premium CSS Design System
- **LLM**: Google Gemini 1.5 Flash (Primary) + OpenAI GPT-4o-mini (Fallback)

---

## 🛠️ Local Setup

### 1. Configure API Keys

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_google_ai_key
# OR
OPENAI_API_KEY=your_openai_key
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

### 3. Frontend Setup

In a new terminal:

```bash
cd frontend
npm install
npm start
```

- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:8000/api/](http://localhost:8000/api/)

### 4. Seed Sample Data (Optional)

To see the dashboard in action immediately:

```bash
python manage.py seed_tickets
```

---

## 📡 API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/tickets/` | `GET` | List all tickets (supports `category`, `priority`, `status`, and `search` filters) |
| `/api/tickets/` | `POST` | Create a new ticket |
| `/api/tickets/<id>/` | `PATCH` | Update ticket status |
| `/api/tickets/stats/` | `GET` | Aggregated metrics for the dashboard |
| `/api/tickets/classify/` | `POST` | Get AI suggested category/priority for a description |

---

## 🧠 AI Integration

**Model Choice: Google Gemini 1.5 Flash**

| Feature | Why Gemini? |
|---------|-------------|
| **Latency** | Near-instant response times, essential for typing-based suggestions. |
| **Accuracy** | High-fidelity JSON output for constrained categorization. |
| **Reliability** | Built-in fallback to OpenAI GPT-4o-mini if the primary service is unavailable. |

---

## 💎 Design System

This project implements a **Premium Developer Experience** aesthetic:
- **Glassmorphism**: Translucent surfaces using `backdrop-filter` for a modern, depth-focused UI.
- **Typography**: Utilizing the `Outfit` variable font.
- **Micro-animations**: Subtle state transitions for immediate user feedback.
- **Dark Mode Native**: A custom-designed dark theme.

---

## 📊 Technical Highlights

- **Database-Level Aggregation**: Statistics are calculated directly in SQLite/PostgreSQL using Django's `aggregate` and `annotate`.
- **Circular Status Flow**: Tickets flow from `Open` → `In Progress` → `Resolved` → `Closed`.
- **Flexible Search**: Global search filters across both title and description.
