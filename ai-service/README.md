AI microservice (Python)

This folder is a placeholder for future AI microservices. Idea:

- small FastAPI app exposing endpoints like /suggest-appointment, /classify-intent
- deploy separately and call from Go or frontend

Example quickstart (future):

1. python -m venv .venv
2. . .venv/bin/activate
3. pip install fastapi uvicorn
4. uvicorn main:app --reload --port 8001

