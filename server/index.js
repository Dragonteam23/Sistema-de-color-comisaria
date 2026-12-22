import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import {
  createIncident,
  deleteIncident,
  getDatabaseStats,
  getIncidentById,
  listIncidents,
  updateIncident
} from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '1mb' }));

function validateIncidentBody(body) {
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

app.get('/api/health', (_req, res) => {
  try {
    const stats = getDatabaseStats();
    res.json({ ok: true, engine: 'sqlite', ...stats });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/incidents', (_req, res) => {
  try {
    const items = listIncidents();
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: 'Error leyendo la base de datos.' });
  }
});

app.post('/api/incidents', (req, res) => {
  const { data, error } = validateIncidentBody(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const created = createIncident(data);
    res.status(201).json({ item: created });
  } catch (err) {
    res.status(500).json({ error: 'Error guardando el parte en la base de datos.' });
  }
});

app.put('/api/incidents/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID de parte inválido.' });
  }

  const { data, error } = validateIncidentBody(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const existing = getIncidentById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Parte no encontrado.' });
    }
    const updated = updateIncident(id, data);
    res.json({ item: updated });
  } catch (err) {
    res.status(500).json({ error: 'Error actualizando el parte.' });
  }
});

app.delete('/api/incidents/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID de parte inválido.' });
  }

  try {
    const deleted = deleteIncident(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Parte no encontrado.' });
    }
    res.json({ ok: true, deletedId: id });
  } catch (err) {
    res.status(500).json({ error: 'Error eliminando el parte.' });
  }
});

if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, '127.0.0.1', () => {
  console.log(`[S.I.P. LOMAS API] Servidor SQLite activo en http://127.0.0.1:${PORT}`);
});
