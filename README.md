Appointment-AI — FastAPI backend + Next.js frontend

Overview
- FastAPI backend (Python) with SQLite persistence in `backend/`.
- Next.js frontend scaffold under `frontend/` which rewrites `/api/*` to the FastAPI backend during development.

Run the backend (Python)

```bash
cd /Users/harsgupta/Desktop/Appointment-AI/backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
./run.sh
```

This launches the FastAPI server with reload on port 8000.

Run the frontend (Next.js)

```bash
cd /Users/harsgupta/Desktop/Appointment-AI/frontend
npm install
npm run dev
```

Open http://localhost:3000 and the frontend will proxy `/api/*` requests to the backend at port 8000.

Notes and next steps
- The backend seeds a small set of providers and has endpoints:
	- GET /api/providers
	- GET /api/appointments
	- POST /api/appointments
- Time handling uses naive ISO strings from the browser's datetime-local inputs — before production we'll add timezone support and better validation.
- Next steps: convert the current simple booking UI to Next.js pages, add provider management, auth for providers/admins, email confirmations, and Python AI microservices for smart scheduling.
