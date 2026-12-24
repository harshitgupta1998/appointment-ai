async function fetchProviders() {
  const res = await fetch('/api/providers');
  return res.json();
}

async function fetchAppointments(provider_id) {
  const q = provider_id ? `?provider_id=${provider_id}` : '';
  const res = await fetch('/api/appointments' + q);
  return res.json();
}

function el(id) { return document.getElementById(id); }

async function init() {
  const providers = await fetchProviders();
  const sel = el('provider');
  sel.innerHTML = providers.map(p => `<option value="${p.id}">${p.name} (${p.type})</option>`).join('');

  sel.addEventListener('change', () => renderAppointments());

  el('book').addEventListener('click', async () => {
    const payload = {
      provider_id: parseInt(el('provider').value || '0', 10),
      customer_name: el('name').value.trim(),
      customer_email: el('email').value.trim(),
      start_time: el('start').value,
      end_time: el('end').value,
      notes: el('notes').value.trim()
    };

    el('msg').textContent = '';

    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.status === 201) {
      el('msg').textContent = 'Appointment created.';
      renderAppointments();
    } else {
      const err = await res.json();
      el('msg').textContent = err.error || 'Error';
    }
  });

  renderAppointments();
}

async function renderAppointments() {
  const provider_id = el('provider').value;
  const list = await fetchAppointments(provider_id);
  const container = el('list');
  if (!list.length) {
    container.innerHTML = '<div>No appointments</div>';
    return;
  }
  container.innerHTML = list.map(a => {
    return `<div class="appt"><strong>${a.customer_name}</strong> <small>${a.customer_email || ''}</small><div>${a.start_time} → ${a.end_time}</div><div>${a.notes || ''}</div></div>`;
  }).join('');
}

init().catch(err => console.error(err));
