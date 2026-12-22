import { useMemo, useState } from 'react';
import { Crosshair, Pencil, Trash2 } from 'lucide-react';

export default function RightPanel({
  incidents,
  loading,
  onFocusSpot,
  onEditIncident,
  onDeleteIncident
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const stats = useMemo(() => {
    if (incidents.length === 0) {
      return { topModLabel: '-', topFranjaLabel: '-', top3Spots: [] };
    }

    const modCounts = {};
    const franjaCounts = {};
    const spotGroups = {};

    incidents.forEach(d => {
      modCounts[d.tipo] = (modCounts[d.tipo] || 0) + 1;
      franjaCounts[d.franja] = (franjaCounts[d.franja] || 0) + 1;

      if (!spotGroups[d.interseccion]) {
        spotGroups[d.interseccion] = { count: 0, item: d };
      }
      spotGroups[d.interseccion].count += 1;
    });

    const topMod = Object.entries(modCounts).sort((a, b) => b[1] - a[1])[0];
    const topFranja = Object.entries(franjaCounts).sort((a, b) => b[1] - a[1])[0];
    const top3Spots = Object.values(spotGroups)
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    return {
      topModLabel: `${topMod[0]} (${topMod[1]})`,
      topFranjaLabel: topFranja[0],
      top3Spots
    };
  }, [incidents]);

  return (
    <aside className="xl:col-span-4 flex flex-col gap-4">
      <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2.5">
        <div className="bg-tactical-900 border border-slate-800 rounded-xl p-3">
          <span className="text-[10px] font-mono uppercase text-slate-400 block">Partes Filtrados</span>
          <span className="text-2xl font-bold font-mono text-white mt-1 block">{incidents.length}</span>
        </div>

        <div className="bg-tactical-900 border border-slate-800 rounded-xl p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase text-slate-400 block">Modalidad Predom.</span>
          <span className="text-xs sm:text-sm font-bold text-red-400 mt-1.5 block truncate">
            {stats.topModLabel}
          </span>
        </div>

        <div className="bg-tactical-900 border border-slate-800 rounded-xl p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase text-slate-400 block">Franja Crítica</span>
          <span className="text-xs sm:text-sm font-bold text-amber-400 mt-1.5 block truncate">
            {stats.topFranjaLabel}
          </span>
        </div>
      </div>

      <div className="bg-tactical-900 border border-amber-500/30 rounded-xl p-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex min-w-0 items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
            <Crosshair className="w-4 h-4" />
            <span>Top 3 Puntos Críticos — Despliegue Preventivo</span>
          </div>
          <span className="text-[10px] font-mono text-amber-300/80 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-700/40">
            ORDEN DEL DÍA
          </span>
        </div>
        <p className="text-[11px] text-slate-400 mb-3">
          Intersecciones prioritarias para consigna o patrullaje preventivo según filtros:
        </p>

        <div className="space-y-2">
          {stats.top3Spots.length === 0 ? (
            <div className="text-xs text-slate-500 italic">
              No se registran partes para los filtros actuales.
            </div>
          ) : (
            stats.top3Spots.map((group, idx) => {
              const spot = group.item;
              return (
                <div
                  key={spot.interseccion}
                  onClick={() => onFocusSpot(spot.lat, spot.lng)}
                  className="cursor-pointer bg-tactical-950/90 hover:bg-slate-800/90 border border-slate-800 hover:border-amber-500/50 rounded-lg p-2.5 transition flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-400 font-mono text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                        #{idx + 1}
                      </span>
                      <span className="text-xs font-semibold text-white truncate">{spot.interseccion}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 pl-5 truncate">
                      {spot.comisaria} • <span className="text-amber-300">{spot.franja}</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono bg-red-500/15 text-red-400 border border-red-500/30 px-1.5 py-0.5 rounded flex-shrink-0">
                    {group.count} {group.count === 1 ? 'HECHO' : 'HECHOS'}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="bg-tactical-900 border border-slate-800 rounded-xl p-4 shadow-lg flex-1 flex flex-col min-h-[280px]">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
              Libro de Guardia Digital
            </h2>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            {incidents.length} {incidents.length === 1 ? 'parte' : 'partes'}
          </span>
        </div>

        <div className="space-y-2.5 overflow-y-auto max-h-[360px] pr-1">
          {loading ? (
            <div className="text-xs text-slate-400 p-4 text-center font-mono">
              Cargando registros desde Firestore...
            </div>
          ) : incidents.length === 0 ? (
            <div className="text-xs text-slate-500 italic p-3 text-center">
              Sin partes cargados en este filtro.
            </div>
          ) : (
            incidents.map(item => {
              const confirming = confirmDeleteId === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => onFocusSpot(item.lat, item.lng)}
                  className="cursor-pointer bg-tactical-950 hover:bg-slate-800/70 border border-slate-800/90 hover:border-cyan-500/40 rounded-lg p-3 transition"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      {item.sumario}
                    </span>
                    <span className="text-[10px] font-mono text-cyan-400 truncate">{item.comisaria}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-1">
                    <span className="text-[10px] font-mono font-bold uppercase text-red-400">{item.tipo}</span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {item.daysAgo < 0.05 ? 'RECIÉN CARGADO' : item.fechaHora}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-slate-100 truncate mt-1">{item.interseccion}</p>
                  {item.observaciones && (
                    <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">{item.observaciones}</p>
                  )}

                  <div className="mt-2 pt-1.5 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
                    <span className="truncate">
                      {item.barrio} • {item.franja} • <span className="text-slate-300">{item.oficial}</span>
                    </span>

                    <div
                      className="flex items-center gap-1 flex-shrink-0"
                      onClick={e => e.stopPropagation()}
                    >
                      {confirming ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDeleteIncident(item);
                            }}
                            className="px-1.5 py-0.5 rounded bg-red-600 hover:bg-red-500 text-white font-semibold"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                          >
                            No
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            title="Editar parte"
                            onClick={() => onEditIncident(item)}
                            className="p-1 rounded text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Eliminar parte"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="p-1 rounded text-slate-400 hover:text-red-400 hover:bg-slate-800 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}
