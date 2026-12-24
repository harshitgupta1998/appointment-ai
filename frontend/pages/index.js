import { useEffect, useState } from 'react'

export default function Home({ theme, setTheme }) {
  const [providers, setProviders] = useState([])
  const [appointments, setAppointments] = useState([])
  const [providerId, setProviderId] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [startDate, setStartDate] = useState('')
  const [startTime, setStartTime] = useState('')
  const [duration, setDuration] = useState('30')
  const [notes, setNotes] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    fetch('/api/providers').then(r => r.json()).then(data => {
      setProviders(data)
      if (data && data.length) setProviderId(String(data[0].id))
    })
  }, [])

  useEffect(() => {
    if (!providerId) return
    fetch(`/api/appointments?provider_id=${providerId}`).then(r => r.json()).then(setAppointments)
  }, [providerId])

  function computeEndIso() {
    if (!startDate || !startTime) return ''
    const [year, month, day] = startDate.split('-').map(Number)
    const [hour, minute] = startTime.split(':').map(Number)
    const dt = new Date(year, month - 1, day, hour, minute)
    dt.setMinutes(dt.getMinutes() + parseInt(duration, 10))
    const pad = n => String(n).padStart(2, '0')
    return `${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`
  }

  async function book() {
    setMsg('')
    if (!name || !startDate || !startTime) {
      setMsg('Please fill name, start date and time')
      return
    }
    // construct local datetime strings without timezone like YYYY-MM-DDTHH:MM
    const startIso = `${startDate}T${startTime}`
    // compute end time by adding duration minutes
    const [year, month, day] = startDate.split('-').map(Number)
    const [hour, minute] = startTime.split(':').map(Number)
    const dt = new Date(year, month - 1, day, hour, minute)
    dt.setMinutes(dt.getMinutes() + parseInt(duration, 10))
    const pad = n => String(n).padStart(2, '0')
    const endIso = `${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`

    const payload = {
      provider_id: parseInt(providerId || '0', 10),
      customer_name: name,
      customer_email: email,
      start_time: startIso,
      end_time: endIso,
      notes: notes
    }
    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    if (res.status === 201 || res.status === 200) {
      setMsg('Appointment created')
      setName('')
      setEmail('')
      setStart('')
      setEnd('')
      setNotes('')
      // refresh
      fetch(`/api/appointments?provider_id=${providerId}`).then(r => r.json()).then(setAppointments)
    } else {
      const err = await res.json().catch(() => ({ detail: 'Error' }))
      setMsg(err.detail || err.error || 'Error creating appointment')
    }
  }

  return (
    <main className="container">
      <div className="header">
        <h1>Book an Appointment</h1>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div className="muted">Simple scheduling • works for doctors or any service</div>
          <select value={theme} onChange={e => setTheme(e.target.value)} style={{ padding: 8, borderRadius: 8 }}>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="crazy">Crazy</option>
          </select>
        </div>
      </div>

      <section className="glass">
        <label style={{ display: 'block', marginTop: 8 }}>Provider</label>
        <select value={providerId} onChange={e => setProviderId(e.target.value)}>
          {providers.map(p => <option key={p.id} value={p.id}>{p.name} ({p.type})</option>)}
        </select>

        <label>Your name</label>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Full name" />

        <label>Email (optional)</label>
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />

        <div className="row" style={{ marginTop: 8 }}>
          <div className="col">
            <label>Start date</label>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div className="col">
            <label>Start time</label>
            <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} />
          </div>
          <div style={{ width: 160 }}>
            <label>Duration</label>
            <select value={duration} onChange={e => setDuration(e.target.value)}>
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">1 hour</option>
            </select>
          </div>
        </div>

        <label>Notes</label>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
          <button className="primary" onClick={book}>Book appointment</button>
          <div className="muted">{msg}</div>
          <div style={{ marginLeft: 'auto', textAlign: 'right' }} className="muted">Start: {startDate && startTime ? `${startDate} ${startTime}` : '-'}<br/>End: {computeEndIso() || '-'}</div>
        </div>
      </section>

      <section style={{ marginTop: 20 }}>
        <h2>Existing appointments</h2>
        <div>
          {appointments.length === 0 && <div>No appointments</div>}
          {appointments.map(a => (
            <div key={a.id} style={{ border: '1px solid #ddd', padding: 8, marginBottom: 8 }}>
              <strong>{a.customer_name}</strong> <small style={{ marginLeft: 8 }}>{a.customer_email || ''}</small>
              <div>{a.start_time} → {a.end_time}</div>
              <div>{a.notes}</div>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
