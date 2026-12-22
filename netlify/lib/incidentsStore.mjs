import { getStore } from '@netlify/blobs';

const STORE_NAME = 'sip-lomas-incidents';
const KEY_PREFIX = 'inc-';

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatDisplayDateTime(isoLocal) {
  const parsed = new Date(isoLocal);
  if (Number.isNaN(parsed.getTime())) return isoLocal;
  return `${pad2(parsed.getDate())}/${pad2(parsed.getMonth() + 1)}/${parsed.getFullYear()} ${pad2(parsed.getHours())}:${pad2(parsed.getMinutes())}`;
}

export function toLocalIsoInput(dateObj) {
  const offsetMs = dateObj.getTimezoneOffset() * 60000;
  return new Date(dateObj.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function validateIncidentBody(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Cuerpo de solicitud inválido.' };
  }

  const requiredStrings = ['sumario', 'comisaria', 'barrio', 'interseccion', 'tipo', 'franja', 'oficial'];
  for (const field of requiredStrings) {
    if (typeof body[field] !== 'string' || !body[field].trim()) {
      return { error: `El campo "${field}" es obligatorio.` };
    }
  }

  const lat = Number(body.lat);
  const lng = Number(body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return { error: 'Coordenadas geográficas inválidas.' };
  }

  const rawIntensidad = body.intensidad !== undefined ? Number(body.intensidad) : 1.0;
  const intensidad = Number.isFinite(rawIntensidad) ? Math.max(0.2, Math.min(1.5, rawIntensidad)) : 1.0;

  return {
    data: {
      sumario: body.sumario.trim(),
      comisaria: body.comisaria.trim(),
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      barrio: body.barrio.trim(),
      interseccion: body.interseccion.trim(),
      tipo: body.tipo.trim(),
      franja: body.franja.trim(),
      occurredAt: typeof body.occurredAt === 'string' && body.occurredAt.trim() ? body.occurredAt.trim() : undefined,
      oficial: body.oficial.trim(),
      observaciones: typeof body.observaciones === 'string' ? body.observaciones.trim() : '',
      intensidad
    }
  };
}

function serializeRecord(item) {
  const parsedTime = Date.parse(item.occurredAt);
  const diffDays = Number.isNaN(parsedTime) ? 0 : Math.max(0, (Date.now() - parsedTime) / 86400000);
  return {
    ...item,
    daysAgo: Number(diffDays.toFixed(2))
  };
}

function getIncidentsStore() {
  return getStore({ name: STORE_NAME, consistency: 'strong' });
}

export async function listAllIncidents() {
  const store = getIncidentsStore();
  const keys = [];

  for await (const page of store.list({ prefix: KEY_PREFIX, paginate: true })) {
    for (const blob of page.blobs) {
      keys.push(blob.key);
    }
  }

  const records = await Promise.all(
    keys.map(key => store.get(key, { type: 'json', consistency: 'strong' }))
  );

  return records
    .filter(Boolean)
    .map(serializeRecord)
    .sort((a, b) => {
      const cmp = String(b.occurredAt || '').localeCompare(String(a.occurredAt || ''));
      return cmp !== 0 ? cmp : Number(b.id) - Number(a.id);
    });
}

export async function countAllIncidents() {
  const store = getIncidentsStore();
  let count = 0;
  for await (const page of store.list({ prefix: KEY_PREFIX, paginate: true })) {
    count += page.blobs.length;
  }
  return count;
}

export async function createIncidentRecord(payload) {
  const store = getIncidentsStore();
  const id = Date.now() * 10 + Math.floor(Math.random() * 10);
  const nowIso = new Date().toISOString();
  const occurredAt = payload.occurredAt || toLocalIsoInput(new Date());

  const record = {
    id,
    sumario: payload.sumario,
    comisaria: payload.comisaria,
    lat: payload.lat,
    lng: payload.lng,
    barrio: payload.barrio,
    interseccion: payload.interseccion,
    tipo: payload.tipo,
    franja: payload.franja,
    occurredAt,
    fechaHora: formatDisplayDateTime(occurredAt),
    oficial: payload.oficial,
    observaciones: payload.observaciones || '',
    intensidad: payload.intensidad ?? 1.0,
    createdAt: nowIso,
    updatedAt: nowIso
  };

  await store.setJSON(`${KEY_PREFIX}${id}`, record);
  return serializeRecord(record);
}

export async function updateIncidentRecord(id, payload) {
  const store = getIncidentsStore();
  const key = `${KEY_PREFIX}${id}`;
  const existing = await store.get(key, { type: 'json', consistency: 'strong' });
  if (!existing) return null;

  const occurredAt = payload.occurredAt || existing.occurredAt;
  const updated = {
    ...existing,
    sumario: payload.sumario,
    comisaria: payload.comisaria,
    lat: payload.lat,
    lng: payload.lng,
    barrio: payload.barrio,
    interseccion: payload.interseccion,
    tipo: payload.tipo,
    franja: payload.franja,
    occurredAt,
    fechaHora: formatDisplayDateTime(occurredAt),
    oficial: payload.oficial,
    observaciones: payload.observaciones ?? '',
    intensidad: payload.intensidad ?? existing.intensidad,
    updatedAt: new Date().toISOString()
  };

  await store.setJSON(key, updated);
  return serializeRecord(updated);
}

export async function deleteIncidentRecord(id) {
  const store = getIncidentsStore();
  const key = `${KEY_PREFIX}${id}`;
  const existing = await store.get(key, { type: 'json', consistency: 'strong' });
  if (!existing) return false;

  await store.delete(key);
  return true;
}
