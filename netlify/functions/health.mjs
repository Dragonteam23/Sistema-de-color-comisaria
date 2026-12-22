import { countAllIncidents } from '../lib/incidentsStore.mjs';

export default async () => {
  try {
    const totalIncidents = await countAllIncidents();
    return Response.json({
      ok: true,
      engine: 'netlify-blobs',
      totalIncidents
    });
  } catch (err) {
    return Response.json(
      { ok: false, error: err?.message || 'Error conectando con Netlify Blobs.' },
      { status: 500 }
    );
  }
};

export const config = {
  path: '/api/health',
  method: ['GET']
};
