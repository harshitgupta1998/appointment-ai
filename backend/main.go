package main

import (
	"database/sql"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"path/filepath"

	_ "modernc.org/sqlite"
)

var db *sql.DB

type Provider struct {
	ID   int    `json:"id"`
	Name string `json:"name"`
	Type string `json:"type"`
}

type Appointment struct {
	ID            int    `json:"id"`
	ProviderID    int    `json:"provider_id"`
	CustomerName  string `json:"customer_name"`
	CustomerEmail string `json:"customer_email"`
	StartTime     string `json:"start_time"`
	EndTime       string `json:"end_time"`
	Notes         string `json:"notes"`
	CreatedAt     string `json:"created_at"`
}

// withCORS wraps handlers to apply simple CORS headers and handle preflight.
func withCORS(h http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		h(w, r)
	}
}

func main() {
	cwd, _ := os.Getwd()
	dbPath := filepath.Join(cwd, "appointments.db")
	var err error
	db, err = sql.Open("sqlite", dbPath)
	if err != nil {
		log.Fatal(err)
	}

	if _, err := os.Stat(dbPath); os.IsNotExist(err) {
		if err := createSchema(); err != nil {
			log.Fatal(err)
		}
	}

	http.Handle("/static/", http.StripPrefix("/static/", http.FileServer(http.Dir("../frontend/public"))))

	http.HandleFunc("/api/providers", withCORS(providersHandler))
	http.HandleFunc("/api/appointments", withCORS(appointmentsHandler))

	port := os.Getenv("PORT")
	if port == "" {
		port = "3333"
	}
	log.Printf("Listening on :%s\n", port)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}

func createSchema() error {
	stmts := []string{
		`CREATE TABLE providers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, type TEXT NOT NULL);`,
		`CREATE TABLE appointments (id INTEGER PRIMARY KEY AUTOINCREMENT, provider_id INTEGER, customer_name TEXT NOT NULL, customer_email TEXT, start_time TEXT NOT NULL, end_time TEXT NOT NULL, notes TEXT, created_at TEXT DEFAULT (datetime('now')));`,
		`INSERT INTO providers (name, type) VALUES ('Dr. Priya Sharma', 'doctor'), ('Dr. Ajay Mehta', 'doctor'), ('Dental Clinic', 'dentist'), ('Therapy Center', 'therapist');`,
	}
	for _, s := range stmts {
		if _, err := db.Exec(s); err != nil {
			return err
		}
	}
	return nil
}


func providersHandler(w http.ResponseWriter, r *http.Request) {
	rows, err := db.Query("SELECT id, name, type FROM providers ORDER BY name")
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()
	var out []Provider
	for rows.Next() {
		var p Provider
		if err := rows.Scan(&p.ID, &p.Name, &p.Type); err == nil {
			out = append(out, p)
		}
	}
	writeJSON(w, out)
}

func appointmentsHandler(w http.ResponseWriter, r *http.Request) {
	switch r.Method {
	case "GET":
		// optional provider filter
		pid := r.URL.Query().Get("provider_id")
		var rows *sql.Rows
		var err error
		if pid != "" {
			rows, err = db.Query("SELECT id, provider_id, customer_name, customer_email, start_time, end_time, notes, created_at FROM appointments WHERE provider_id = ? ORDER BY start_time", pid)
		} else {
			rows, err = db.Query("SELECT id, provider_id, customer_name, customer_email, start_time, end_time, notes, created_at FROM appointments ORDER BY start_time")
		}
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		defer rows.Close()
		var out []Appointment
		for rows.Next() {
			var a Appointment
			if err := rows.Scan(&a.ID, &a.ProviderID, &a.CustomerName, &a.CustomerEmail, &a.StartTime, &a.EndTime, &a.Notes, &a.CreatedAt); err == nil {
				out = append(out, a)
			}
		}
		writeJSON(w, out)
	case "POST":
		var a Appointment
		if err := json.NewDecoder(r.Body).Decode(&a); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}
		if a.CustomerName == "" || a.StartTime == "" || a.EndTime == "" {
			http.Error(w, "missing fields", http.StatusBadRequest)
			return
		}
		// naive overlap check
		var exists int
		if err := db.QueryRow(`SELECT 1 FROM appointments WHERE provider_id = ? AND NOT (end_time <= ? OR start_time >= ?) LIMIT 1`, a.ProviderID, a.StartTime, a.EndTime).Scan(&exists); err == nil {
			http.Error(w, "time slot unavailable", http.StatusConflict)
			return
		}
		res, err := db.Exec(`INSERT INTO appointments (provider_id, customer_name, customer_email, start_time, end_time, notes) VALUES (?, ?, ?, ?, ?, ?)`, a.ProviderID, a.CustomerName, a.CustomerEmail, a.StartTime, a.EndTime, a.Notes)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		id, _ := res.LastInsertId()
		writeJSON(w, map[string]interface{}{"id": id})
	default:
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
	}
}

func writeJSON(w http.ResponseWriter, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	enc := json.NewEncoder(w)
	enc.SetIndent("", "  ")
	enc.Encode(v)
}
