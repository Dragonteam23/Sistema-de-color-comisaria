import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import { authReady, db } from '../firebase';

const incidentsCollection = collection(db, 'incidents');

function pad2(value) {
  return String(value).padStart(2, '0');
}

function formatDisplayDateTime(isoLocal) {
  const parsed = new Date(isoLocal);
  if (Number.isNaN(parsed.getTime())) return isoLocal;
  return `${pad2(parsed.getDate())}/${pad2(parsed.getMonth() + 1)}/${parsed.getFullYear()} ${pad2(parsed.getHours())}:${pad2(parsed.getMinutes())}`;
}

function toLocalIsoInput(dateObj) {
  const offsetMs = dateObj.getTimezoneOffset() * 60000;
  return new Date(dateObj.getTime() - offsetMs).toISOString().slice(0, 16);
}

function normalizeIncident(id, data) {
  const occurredAt = data.occurredAt || toLocalIsoInput(new Date());
  const parsedTime = Date.parse(occurredAt);
  const diffDays = Number.isNaN(parsedTime) ? 0 : Math.max(0, (Date.now() - parsedTime) / 86400000);

  return {
    id,
    ...data,
    occurredAt,
    fechaHora: data.fechaHora || formatDisplayDateTime(occurredAt),
    daysAgo: Number(diffDays.toFixed(2)),
    lat: Number(data.lat),
    lng: Number(data.lng),
    intensidad: Number(data.intensidad)
  };
}

function prepareIncident(incident) {
  const occurredAt = typeof incident.occurredAt === 'string' && incident.occurredAt.trim()
    ? incident.occurredAt.trim()
    : toLocalIsoInput(new Date());

  return {
    sumario: incident.sumario,
    comisaria: incident.comisaria,
    lat: Number(incident.lat),
    lng: Number(incident.lng),
    barrio: incident.barrio,
    interseccion: incident.interseccion,
    tipo: incident.tipo,
    franja: incident.franja,
    occurredAt,
    fechaHora: formatDisplayDateTime(occurredAt),
    oficial: incident.oficial,
    observaciones: incident.observaciones || '',
    intensidad: Number(incident.intensidad ?? 1)
  };
}

export async function fetchHealth() {
  await authReady;
  await getDocs(query(incidentsCollection, limit(1)));
  return { ok: true, engine: 'firestore' };
}

export async function fetchIncidents() {
  await authReady;
  const snapshot = await getDocs(incidentsCollection);
  const incidents = snapshot.docs.map(document => normalizeIncident(document.id, document.data()));
  return incidents.sort((a, b) => String(b.occurredAt).localeCompare(String(a.occurredAt)));
}

export async function createIncidentApi(incident) {
  await authReady;
  const prepared = prepareIncident(incident);
  const reference = await addDoc(incidentsCollection, {
    ...prepared,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return normalizeIncident(reference.id, prepared);
}

export async function updateIncidentApi(id, incident) {
  await authReady;
  const prepared = prepareIncident(incident);
  await updateDoc(doc(db, 'incidents', id), {
    ...prepared,
    updatedAt: serverTimestamp()
  });
  return normalizeIncident(id, prepared);
}

export async function deleteIncidentApi(id) {
  await authReady;
  await deleteDoc(doc(db, 'incidents', id));
}
