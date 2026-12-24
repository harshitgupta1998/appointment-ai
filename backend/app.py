from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import sqlite3
import os
from typing import Optional, List

DB_PATH = os.path.join(os.path.dirname(__file__), 'appointments.db')

def get_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    need_seed = not os.path.exists(DB_PATH)
    conn = get_db()
    if need_seed:
        cur = conn.cursor()
        cur.executescript('''
        CREATE TABLE providers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, type TEXT NOT NULL);
        CREATE TABLE appointments (id INTEGER PRIMARY KEY AUTOINCREMENT, provider_id INTEGER, customer_name TEXT NOT NULL, customer_email TEXT, start_time TEXT NOT NULL, end_time TEXT NOT NULL, notes TEXT, created_at TEXT DEFAULT (datetime('now')));
        INSERT INTO providers (name, type) VALUES ('Dr. Priya Sharma', 'doctor'), ('Dr. Ajay Mehta', 'doctor'), ('Dental Clinic', 'dentist'), ('Therapy Center', 'therapist');
        ''')
        conn.commit()
    return conn

app = FastAPI()
db = init_db()

class AppointmentIn(BaseModel):
    provider_id: Optional[int]
    customer_name: str
    customer_email: Optional[str] = None
    start_time: str
    end_time: str
    notes: Optional[str] = None

class Provider(BaseModel):
    id: int
    name: str
    type: str

@app.get('/api/providers', response_model=List[Provider])
def list_providers():
    cur = db.execute('SELECT id, name, type FROM providers ORDER BY name')
    rows = cur.fetchall()
    return [Provider(**dict(r)) for r in rows]

@app.get('/api/appointments')
def list_appointments(provider_id: Optional[int] = None):
    if provider_id:
        cur = db.execute('SELECT * FROM appointments WHERE provider_id = ? ORDER BY start_time', (provider_id,))
    else:
        cur = db.execute('SELECT * FROM appointments ORDER BY start_time')
    rows = cur.fetchall()
    return [dict(r) for r in rows]

@app.post('/api/appointments', status_code=201)
def create_appointment(a: AppointmentIn):
    if not a.customer_name or not a.start_time or not a.end_time:
        raise HTTPException(status_code=400, detail='missing fields')

    # basic overlap check
    cur = db.execute('SELECT 1 FROM appointments WHERE provider_id = ? AND NOT (end_time <= ? OR start_time >= ?) LIMIT 1', (a.provider_id, a.start_time, a.end_time))
    if cur.fetchone():
        raise HTTPException(status_code=409, detail='time slot unavailable')

    res = db.execute('INSERT INTO appointments (provider_id, customer_name, customer_email, start_time, end_time, notes) VALUES (?, ?, ?, ?, ?, ?)', (a.provider_id, a.customer_name, a.customer_email, a.start_time, a.end_time, a.notes))
    db.commit()
    id = res.lastrowid
    cur = db.execute('SELECT * FROM appointments WHERE id = ?', (id,))
    row = cur.fetchone()
    return dict(row)
