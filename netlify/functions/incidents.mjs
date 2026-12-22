import {
  createIncidentRecord,
  deleteIncidentRecord,
  listAllIncidents,
  updateIncidentRecord,
  validateIncidentBody
} from '../lib/incidentsStore.mjs';

export default async (req, context) => {
  const idParam = context.params?.id;

  try {
    if (req.method === 'GET' && !idParam) {
      const items = await listAllIncidents();
      return Response.json({ items });
    }

    if (req.method === 'POST' && !idParam) {
      const body = await req.json().catch(() => null);
      const { data, error } = validateIncidentBody(body);
      if (error) return Response.json({ error }, { status: 400 });

      const item = await createIncidentRecord(data);
      return Response.json({ item }, { status: 201 });
    }

    if (req.method === 'PUT' && idParam) {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) {
        return Response.json({ error: 'ID de parte inválido.' }, { status: 400 });
      }

      const body = await req.json().catch(() => null);
      const { data, error } = validateIncidentBody(body);
      if (error) return Response.json({ error }, { status: 400 });

      const updated = await updateIncidentRecord(id, data);
      if (!updated) {
        return Response.json({ error: 'Parte no encontrado.' }, { status: 404 });
      }
      return Response.json({ item: updated });
    }

    if (req.method === 'DELETE' && idParam) {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) {
        return Response.json({ error: 'ID de parte inválido.' }, { status: 400 });
      }

      const deleted = await deleteIncidentRecord(id);
      if (!deleted) {
        return Response.json({ error: 'Parte no encontrado.' }, { status: 404 });
      }
      return Response.json({ ok: true, deletedId: id });
    }

    return Response.json({ error: 'Método o ruta no permitida.' }, { status: 405 });
  } catch (err) {
    return Response.json(
      { error: err?.message || 'Error interno procesando la base de datos.' },
      { status: 500 }
    );
  }
};

export const config = {
  path: ['/api/incidents', '/api/incidents/:id'],
  method: ['GET', 'POST', 'PUT', 'DELETE']
};
