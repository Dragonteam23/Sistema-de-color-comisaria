async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Error HTTP ${response.status}`);
  }
  return payload;
}

export function fetchHealth() {
  return requestJson('/api/health');
}

export async function fetchIncidents() {
  const data = await requestJson('/api/incidents');
  return data.items || [];
}

export async function createIncidentApi(incident) {
  const data = await requestJson('/api/incidents', {
    method: 'POST',
    body: JSON.stringify(incident)
  });
  return data.item;
}

export async function updateIncidentApi(id, incident) {
  const data = await requestJson(`/api/incidents/${id}`, {
    method: 'PUT',
    body: JSON.stringify(incident)
  });
  return data.item;
}

export async function deleteIncidentApi(id) {
  return requestJson(`/api/incidents/${id}`, {
    method: 'DELETE'
  });
}
