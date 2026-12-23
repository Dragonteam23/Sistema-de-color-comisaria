import { useEffect, useState } from 'react';
import { Building2, CheckCircle2, ClipboardList, FileBadge, MapPin, X } from 'lucide-react';
import {
  BARRIOS,
  COMISARIAS,
  FRANJAS,
  MODALIDADES,
  PRESET_CORNERS,
  QUICK_TAGS,
  inferBarrioFromCoords,
  inferFranjaFromDatetime
} from '../constants/tacticalData';

function getCurrentLocalIso() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

function parseObsAndTags(obsText) {
  const text = obsText || '';
  const match = text.match(/^\[([^\]]+)\]\s*(.*)$/s);
  if (!match) return { tags: [], cleanObs: text };
  const rawTags = match[1].split('•').map(t => t.trim());
  const validTags = rawTags.filter(t => QUICK_TAGS.includes(t));
  if (validTags.length === 0) return { tags: [], cleanObs: text };
  return { tags: validTags, cleanObs: match[2] || '' };
}

export default function ReportDrawer({
  isOpen,
  editingIncident,
  totalCount,
  pickCoords,
  saving,
  onClose,
  onSyncCoords,
  onFocusCoords,
  onSubmit
}) {
  const [sumario, setSumario] = useState('LP-2026-0001');
  const [oficial, setOficial] = useState('');
  const [comisaria, setComisaria] = useState(COMISARIAS[0].name);
  const [barrio, setBarrio] = useState('Lomas Centro');
  const [presetCorner, setPresetCorner] = useState('');
  const [interseccion, setInterseccion] = useState('');
  const [tipo, setTipo] = useState(MODALIDADES[0]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [occurredAt, setOccurredAt] = useState(getCurrentLocalIso);
  const [franja, setFranja] = useState(() => inferFranjaFromDatetime(getCurrentLocalIso()));
  const [observaciones, setObservaciones] = useState('');
  const [formError, setFormError] = useState('');
  const [addressStatus, setAddressStatus] = useState('');
  const [locatingAddress, setLocatingAddress] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFormError('');

    if (editingIncident) {
      const { tags, cleanObs } = parseObsAndTags(editingIncident.observaciones);
      setSumario(editingIncident.sumario);
      setOficial(editingIncident.oficial);
      setComisaria(editingIncident.comisaria);
      setBarrio(editingIncident.barrio);
      setPresetCorner('');
      setInterseccion(editingIncident.interseccion);
      setTipo(editingIncident.tipo);
      setSelectedTags(tags);
      const dt = editingIncident.occurredAt || getCurrentLocalIso();
      setOccurredAt(dt);
      setFranja(editingIncident.franja);
      setObservaciones(cleanObs);
    } else {
      const nextNum = String(Math.max(0, totalCount) + 1).padStart(4, '0');
      const nowIso = getCurrentLocalIso();
      setSumario(`LP-${new Date().getFullYear()}-${nextNum}`);
      setOficial('');
      setComisaria(COMISARIAS[0].name);
      setBarrio('Lomas Centro');
      setPresetCorner('');
      setInterseccion('');
      setTipo(MODALIDADES[0]);
      setSelectedTags([]);
      setOccurredAt(nowIso);
      setFranja(inferFranjaFromDatetime(nowIso));
      setObservaciones('');
    }
  }, [isOpen, editingIncident, totalCount]);

  // Cuando el usuario hace clic en el mapa, actualiza barrio/texto sugerido
  useEffect(() => {
    if (!isOpen || !pickCoords.fromMapClick) return;
    if (pickCoords.inferredBarrio) {
      setBarrio(pickCoords.inferredBarrio);
    }
    setInterseccion(
      `Esquina marcada en mapa (${pickCoords.inferredBarrio}) [${pickCoords.lat}, ${pickCoords.lng}]`
    );
  }, [isOpen, pickCoords]);

  const handleComisariaChange = name => {
    setComisaria(name);
    const found = COMISARIAS.find(c => c.name === name);
    if (found) {
      setBarrio(found.barrio);
      onSyncCoords(found.lat, found.lng, false);
      onFocusCoords(found.lat, found.lng, 14);
    }
  };

  const handlePresetCornerChange = label => {
    setPresetCorner(label);
    const found = PRESET_CORNERS.find(c => c.label === label);
    if (!found) return;
    setBarrio(found.barrio);
    setInterseccion(found.label);
    onSyncCoords(found.lat, found.lng, false);
    onFocusCoords(found.lat, found.lng, 15);
  };

  const handleLocateAddress = async () => {
    const address = interseccion.trim();
    if (!address) {
      setAddressStatus('Ingresá una calle o intersección para ubicarla.');
      return;
    }

    setLocatingAddress(true);
    setAddressStatus('Buscando ubicación...');
    try {
      const params = new URLSearchParams({
        q: `${address}, Lomas de Zamora, Buenos Aires, Argentina`,
        format: 'jsonv2',
        addressdetails: '1',
        limit: '5',
        countrycodes: 'ar',
        viewbox: '-58.52,-34.69,-58.32,-34.84',
        bounded: '1',
        'accept-language': 'es'
      });
      const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
      if (!response.ok) throw new Error('El servicio de ubicación no respondió.');
      const results = await response.json();
      if (!Array.isArray(results) || results.length === 0) {
        setAddressStatus('No se encontró esa dirección. Probá con una calle/intersección más específica.');
        return;
      }

      const lat = Number(results[0].lat);
      const lng = Number(results[0].lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        throw new Error('El servicio devolvió coordenadas inválidas.');
      }

      const inferredBarrio = inferBarrioFromCoords(lat, lng);
      setBarrio(inferredBarrio);
      onSyncCoords(lat, lng, false);
      onFocusCoords(lat, lng, 17);
      setAddressStatus(`Pin ubicado: ${results[0].display_name || address}`);
    } catch (err) {
      setAddressStatus(err.message || 'No se pudo ubicar la dirección.');
    } finally {
      setLocatingAddress(false);
    }
  };

  const toggleTag = tag => {
    setSelectedTags(prev => (prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]));
  };

  const handleFormSubmit = async e => {
    e.preventDefault();
    setFormError('');

    const tagsPrefix = selectedTags.length > 0 ? `[${selectedTags.join(' • ')}] ` : '';
    const fullObs = `${tagsPrefix}${observaciones.trim()}`.trim();

    try {
      await onSubmit({
        sumario: sumario.trim(),
        oficial: oficial.trim(),
        comisaria,
        barrio,
        interseccion: interseccion.trim(),
        tipo,
        franja,
        occurredAt,
        observaciones: fullObs,
        lat: pickCoords.lat,
        lng: pickCoords.lng,
        intensidad: editingIncident?.intensidad ?? 1.0
      });
    } catch (err) {
      setFormError(err.message || 'No se pudo guardar en la base de datos.');
    }
  };

  const isEditing = Boolean(editingIncident);

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/65 backdrop-blur-[2px] z-[1100]"
        />
      )}

      <aside
        id="register-drawer"
        className={`fixed top-0 right-0 h-full w-full max-w-[470px] bg-tactical-900 border-l-2 border-cyan-500/50 shadow-[-20px_0_50px_rgba(0,0,0,0.85)] z-[1200] transform transition-transform duration-300 flex flex-col ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-slate-800 bg-tactical-950 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
              <FileBadge className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 block">
                Guardia en Comisaría • {isEditing ? 'Edición en Firestore' : 'Carga Oficial'}
              </span>
              <h2 className="text-base font-bold text-white">
                {isEditing ? `Editar Parte ${editingIncident.sumario}` : 'Registrar Parte / Incidente'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          id="station-register-form"
          onSubmit={handleFormSubmit}
          className="flex-1 overflow-y-auto p-4 space-y-4"
        >
          {formError && (
            <div className="bg-red-950/70 border border-red-500/50 text-red-200 text-xs rounded-lg p-3 font-mono">
              {formError}
            </div>
          )}

          <div className="bg-tactical-950/90 border border-slate-800 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 uppercase">
              <Building2 className="w-3.5 h-3.5" />
              <span>1. Datos de Dependencia y Guardia</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">
                  N° DE SUMARIO / PARTE *
                </label>
                <input
                  type="text"
                  required
                  value={sumario}
                  onChange={e => setSumario(e.target.value)}
                  placeholder="LP-2026-0842"
                  className="w-full bg-tactical-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-amber-300 focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">
                  LEGAJO OFICIAL DE GUARDIA *
                </label>
                <input
                  type="text"
                  required
                  value={oficial}
                  onChange={e => setOficial(e.target.value)}
                  placeholder="Ej: Leg. 44.812"
                  className="w-full bg-tactical-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-cyan-300 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">
                COMISARÍA INTERVINIENTE *
              </label>
              <select
                value={comisaria}
                onChange={e => handleComisariaChange(e.target.value)}
                className="w-full bg-tactical-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
              >
                {COMISARIAS.map(c => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-tactical-950/90 border border-slate-800 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 uppercase">
                <MapPin className="w-3.5 h-3.5" />
                <span>2. Ubicación del Hecho</span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/70 px-2 py-0.5 rounded border border-emerald-800/50">
                {pickCoords.lat}, {pickCoords.lng}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-cyan-950/35 border border-cyan-500/30 rounded-lg p-2.5">
              <span className="text-[11px] text-cyan-200 leading-tight">
                Modo activo: podés hacer clic directo en el mapa para capturar la esquina exacta.
              </span>
              <button
                type="button"
                onClick={() => onFocusCoords(pickCoords.lat, pickCoords.lng, 16)}
                className="px-2.5 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-semibold flex-shrink-0 transition"
              >
                Centrar pin en mapa
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">
                  LOCALIDAD / BARRIO *
                </label>
                <select
                  value={barrio}
                  onChange={e => setBarrio(e.target.value)}
                  className="w-full bg-tactical-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                >
                  {BARRIOS.map(b => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">
                  INTERSECCIÓN RÁPIDA
                </label>
                <select
                  value={presetCorner}
                  onChange={e => handlePresetCornerChange(e.target.value)}
                  className="w-full bg-tactical-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                >
                  <option value="">-- Elegir esquina --</option>
                  {PRESET_CORNERS.map(corner => (
                    <option key={corner.label} value={corner.label}>
                      {corner.shortLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">
                CALLE / INTERSECCIÓN EXACTA *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={interseccion}
                  onChange={e => {
                    setInterseccion(e.target.value);
                    setAddressStatus('');
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleLocateAddress();
                    }
                  }}
                  placeholder="Ej: Av. Meeks y Garibaldi"
                  className="min-w-0 flex-1 bg-tactical-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleLocateAddress}
                  disabled={locatingAddress}
                  className="shrink-0 px-3 py-2 rounded-lg border border-cyan-500/40 bg-cyan-500/15 text-cyan-300 text-[11px] font-mono font-bold hover:bg-cyan-500/25 disabled:opacity-50"
                >
                  {locatingAddress ? 'UBICANDO...' : 'UBICAR'}
                </button>
              </div>
              {addressStatus && (
                <p className="mt-1.5 text-[10px] leading-relaxed text-slate-400">
                  {addressStatus}
                </p>
              )}
            </div>
          </div>

          <div className="bg-tactical-950/90 border border-slate-800 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 uppercase">
              <ClipboardList className="w-3.5 h-3.5" />
              <span>3. Modalidad Delictiva y Síntesis</span>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">
                MODALIDAD DELICTIVA *
              </label>
              <select
                value={tipo}
                onChange={e => setTipo(e.target.value)}
                className="w-full bg-tactical-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
              >
                {MODALIDADES.map(m => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1.5">
                ETIQUETAS OPERATIVAS RÁPIDAS
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TAGS.map(tag => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-2.5 py-1 rounded-md text-[11px] border transition ${
                        active
                          ? 'border-cyan-500 bg-cyan-500/25 text-cyan-200 font-semibold'
                          : 'border-slate-700 bg-tactical-900 text-slate-300 hover:border-cyan-500'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">
                  FECHA Y HORA DEL HECHO *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={occurredAt}
                  onChange={e => {
                    const nextDt = e.target.value;
                    setOccurredAt(nextDt);
                    setFranja(inferFranjaFromDatetime(nextDt));
                  }}
                  className="w-full bg-tactical-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">
                  FRANJA HORARIA (AUTO)
                </label>
                <select
                  value={franja}
                  onChange={e => setFranja(e.target.value)}
                  className="w-full bg-tactical-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                >
                  {FRANJAS.map(f => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">
                OBSERVACIONES / SÍNTESIS DEL PARTE
              </label>
              <textarea
                rows={3}
                value={observaciones}
                onChange={e => setObservaciones(e.target.value)}
                placeholder="Detalle breve del modus operandi, sentido de fuga, características de los autores..."
                className="w-full bg-tactical-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none resize-none"
              />
            </div>
          </div>
        </form>

        <div className="p-4 border-t border-slate-800 bg-tactical-950 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-semibold transition"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="station-register-form"
            disabled={saving}
            className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-60 text-white font-bold text-xs sm:text-sm tracking-wide shadow-[0_0_20px_rgba(6,182,212,0.4)] flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {saving
<<<<<<< HEAD
                ? 'GUARDANDO EN FIRESTORE...'
=======
                ? 'GUARDANDO EN SQLITE...'
>>>>>>> 52681a19ca43652110cdba67610e1bedb26c8e77
                : isEditing
                  ? 'GUARDAR CAMBIOS EN BASE'
                  : 'ASENTAR PARTE EN SISTEMA'}
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
