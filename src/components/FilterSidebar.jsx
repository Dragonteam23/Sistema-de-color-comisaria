import { SlidersHorizontal } from 'lucide-react';
import { BARRIOS, COMISARIAS, DAYS_OPTIONS, FRANJAS, MODALIDADES } from '../constants/tacticalData';

export default function FilterSidebar({
  filters,
  showHeatLayer,
  showPinsLayer,
  onFilterChange,
  onToggleLayer,
  onResetFilters
}) {
  return (
    <aside className="xl:col-span-3 bg-tactical-900 border border-slate-800 rounded-xl p-4 shadow-xl flex flex-col gap-3.5">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2 text-cyan-400 font-semibold text-xs uppercase tracking-wider">
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filtros de Análisis</span>
        </div>
        <button
          type="button"
          onClick={onResetFilters}
          className="text-xs text-slate-400 hover:text-cyan-400 underline transition"
        >
          Restablecer
        </button>
      </div>

      <div>
        <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">Localidad / Barrio</label>
        <select
          value={filters.barrio}
          onChange={e => onFilterChange('barrio', e.target.value)}
          className="w-full bg-tactical-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
        >
          <option value="TODOS">Todas las localidades</option>
          {BARRIOS.map(b => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">Comisaría Interviniente</label>
        <select
          value={filters.comisaria}
          onChange={e => onFilterChange('comisaria', e.target.value)}
          className="w-full bg-tactical-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
        >
          <option value="TODAS">Todas (Cra. 1ª a 10ª)</option>
          {COMISARIAS.map(c => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">Modalidad Delictiva</label>
        <select
          value={filters.tipo}
          onChange={e => onFilterChange('tipo', e.target.value)}
          className="w-full bg-tactical-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
        >
          <option value="TODOS">Todas las modalidades</option>
          {MODALIDADES.map(m => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">Franja Horaria</label>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onFilterChange('franja', 'TODAS')}
            className={`col-span-2 px-2.5 py-1.5 rounded-lg text-xs font-medium border text-center transition ${
              filters.franja === 'TODAS'
                ? 'border-cyan-500 bg-cyan-500/20 text-cyan-300'
                : 'border-slate-800 bg-tactical-950 text-slate-400 hover:border-slate-600'
            }`}
          >
            Todas las franjas (24 hs)
          </button>
          {FRANJAS.map(franja => {
            const selected = filters.franja === franja;
            return (
              <button
                key={franja}
                type="button"
                onClick={() => onFilterChange('franja', franja)}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border text-center transition ${
                  selected
                    ? 'border-cyan-500 bg-cyan-500/20 text-cyan-300'
                    : 'border-slate-800 bg-tactical-950 text-slate-400 hover:border-slate-600'
                }`}
              >
                {franja}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">Ventana Temporal</label>
        <div className="grid grid-cols-4 gap-1.5">
          {DAYS_OPTIONS.map(opt => {
            const selected = filters.days === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onFilterChange('days', opt.value)}
                className={`px-1.5 py-1.5 rounded-lg text-[11px] font-mono border transition ${
                  selected
                    ? 'border-cyan-500 bg-cyan-500/20 text-cyan-300'
                    : 'border-slate-800 bg-tactical-950 text-slate-400 hover:border-slate-600'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-2 border-t border-slate-800">
        <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1.5">Capas del Mapa Táctico</label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onToggleLayer('heat')}
            className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition ${
              showHeatLayer
                ? 'border-cyan-500 bg-cyan-500/20 text-cyan-300'
                : 'border-slate-800 bg-tactical-950 text-slate-400'
            }`}
          >
            <span>🔥</span> Mapa de Calor
          </button>
          <button
            type="button"
            onClick={() => onToggleLayer('pins')}
            className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition ${
              showPinsLayer
                ? 'border-cyan-500 bg-cyan-500/20 text-cyan-300'
                : 'border-slate-800 bg-tactical-950 text-slate-400'
            }`}
          >
            <span>📍</span> Pines Exactos
          </button>
        </div>
      </div>

      <div className="mt-auto bg-tactical-950/80 border border-slate-800/80 rounded-lg p-3 space-y-1.5">
        <span className="block text-[10px] font-mono uppercase text-slate-400">Referencias de Pines</span>
        <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-300">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Motochorros
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> Robo Automotor
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Entradera
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-400" /> Hurto Vía Púb.
          </div>
          <div className="flex items-center gap-1.5 col-span-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Actitud Sospechosa / Merodeo
          </div>
        </div>
      </div>
    </aside>
  );
}
