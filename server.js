const express = require('express');
const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();

const DB_PATH = path.join(__dirname, 'appointments.db');

// Ensure DB file exists
const dbExists = fs.existsSync(DB_PATH);
const db = new sqlite3.Database(DB_PATH);

db.serialize(() => {
  if (!dbExists) {
    db.run(`
      CREATE TABLE providers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL
      )
    `);

    db.run(`
      CREATE TABLE appointments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        provider_id INTEGER,
        customer_name TEXT NOT NULL,
        customer_email TEXT,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        notes TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY(provider_id) REFERENCES providers(id)
      )
    `);

    // Seed some providers
    const stmt = db.prepare('INSERT INTO providers (name, type) VALUES (?, ?)');
    stmt.run('Dr. Priya Sharma', 'doctor');
    stmt.run('Dr. Ajay Mehta', 'doctor');
    stmt.run('Dental Clinic', 'dentist');
    stmt.run('Therapy Center', 'therapist');
    stmt.finalize();
  }
});

const app = express();
const PORT = process.env.PORT || 3333;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// List providers (doctors, etc.)
app.get('/api/providers', (req, res) => {
  db.all('SELECT id, name, type FROM providers ORDER BY name', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// List appointments (optional query by provider_id)
app.get('/api/appointments', (req, res) => {
  const { provider_id } = req.query;
  let sql = 'SELECT * FROM appointments';
  const params = [];
  if (provider_id) {
    sql += ' WHERE provider_id = ?';
    params.push(provider_id);
  }
  sql += ' ORDER BY start_time';
  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Create appointment
app.post('/api/appointments', (req, res) => {
  const { provider_id, customer_name, customer_email, start_time, end_time, notes } = req.body;
  if (!customer_name || !start_time || !end_time) {
    return res.status(400).json({ error: 'Missing required fields: customer_name/start_time/end_time' });
  }

  // Basic overlap check: does provider already have an appointment overlapping
  const overlapSql = `
    SELECT 1 FROM appointments
    WHERE provider_id = ?
      AND NOT (end_time <= ? OR start_time >= ?)
    LIMIT 1
  `;
  db.get(overlapSql, [provider_id, start_time, end_time], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row) return res.status(409).json({ error: 'Time slot unavailable' });

    const insertSql = `
      INSERT INTO appointments (provider_id, customer_name, customer_email, start_time, end_time, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    db.run(insertSql, [provider_id, customer_name, customer_email, start_time, end_time, notes], function (err) {
      if (err) return res.status(500).json({ error: err.message });
      db.get('SELECT * FROM appointments WHERE id = ?', [this.lastID], (err2, appt) => {
        if (err2) return res.status(500).json({ error: err2.message });
        res.status(201).json(appt);
      });
    });
  });
});

app.get('/health', (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
