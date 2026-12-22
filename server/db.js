import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'sip-lomas.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA synchronous = NORMAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS incidents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sumario TEXT NOT NULL,
    comisaria TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    barrio TEXT NOT NULL,
    interseccion TEXT NOT NULL,
    tipo TEXT NOT NULL,
    franja TEXT NOT NULL,
    occurred_at TEXT NOT NULL,
    fecha_hora TEXT NOT NULL,
    oficial TEXT NOT NULL,
    observaciones TEXT NOT NULL DEFAULT '',
    intensidad REAL NOT NULL DEFAULT 1.0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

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

function serializeIncident(row) {
  const parsedTime = Date.parse(row.occurred_at);
  const diffDays = Number.isNaN(parsedTime) ? 0 : Math.max(0, (Date.now() - parsedTime) / 86400000);

  return {
    id: row.id,
    sumario: row.sumario,
    comisaria: row.comisaria,
    lat: row.lat,
    lng: row.lng,
    barrio: row.barrio,
    interseccion: row.interseccion,
    tipo: row.tipo,
    franja: row.franja,
    occurredAt: row.occurred_at,
    fechaHora: row.fecha_hora,
    daysAgo: Number(diffDays.toFixed(2)),
    oficial: row.oficial,
    observaciones: row.observaciones,
    intensidad: row.intensidad,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function listIncidents() {
  const rows = db.prepare('SELECT * FROM incidents ORDER BY occurred_at DESC, id DESC').all();
  return rows.map(serializeIncident);
}

export function getIncidentById(id) {
  const row = db.prepare('SELECT * FROM incidents WHERE id = ?').get(id);
  return row ? serializeIncident(row) : null;
}

export function createIncident(payload) {
  const occurredAt = payload.occurredAt || toLocalIsoInput(new Date());
  const fechaHora = formatDisplayDateTime(occurredAt);

  const result = db.prepare(`
    INSERT INTO incidents (
      sumario, comisaria, lat, lng, barrio, interseccion, tipo, franja,
      occurred_at, fecha_hora, oficial, observaciones, intensidad
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    payload.sumario,
    payload.comisaria,
    payload.lat,
    payload.lng,
    payload.barrio,
    payload.interseccion,
    payload.tipo,
    payload.franja,
    occurredAt,
    fechaHora,
    payload.oficial,
    payload.observaciones || '',
    payload.intensidad ?? 1.0
  );

  return getIncidentById(Number(result.lastInsertRowid));
}

export function updateIncident(id, payload) {
  const existing = getIncidentById(id);
  if (!existing) return null;

  const occurredAt = payload.occurredAt || existing.occurredAt;
  const fechaHora = formatDisplayDateTime(occurredAt);

  db.prepare(`
    UPDATE incidents
    SET sumario = ?,
        comisaria = ?,
        lat = ?,
        lng = ?,
        barrio = ?,
        interseccion = ?,
        tipo = ?,
        franja = ?,
        occurred_at = ?,
        fecha_hora = ?,
        oficial = ?,
        observaciones = ?,
        intensidad = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    payload.sumario,
    payload.comisaria,
    payload.lat,
    payload.lng,
    payload.barrio,
    payload.interseccion,
    payload.tipo,
    payload.franja,
    occurredAt,
    fechaHora,
    payload.oficial,
    payload.observaciones ?? '',
    payload.intensidad ?? existing.intensidad,
    id
  );

  return getIncidentById(id);
}

export function deleteIncident(id) {
  const result = db.prepare('DELETE FROM incidents WHERE id = ?').run(id);
  return result.changes > 0;
}

export function getDatabaseStats() {
  const row = db.prepare('SELECT COUNT(*) AS count FROM incidents').get();
  return {
    dbPath: DB_PATH,
    totalIncidents: row?.count ?? 0
  };
}
