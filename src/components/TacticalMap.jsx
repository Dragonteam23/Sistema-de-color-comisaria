import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, Map as MapIcon, SlidersHorizontal } from 'lucide-react';
import {
  BARRIO_CENTERS,
  DEFAULT_HEAT_SETTINGS,
  HEAT_PALETTES,
  PIN_COLOR_MAP
} from '../constants/tacticalData';
import {
  createSmoothHeatLayer,
  escapeHtml,
  renderCorridorHeatmap,
  renderHexHeatmap
} from '../utils/heatmapEngine';

export default function TacticalMap({
  incidents,
  selectedBarrio,
  showHeatLayer,
  showPinsLayer,
  isPickMode,
  pickCoords,
  flyTarget,
  onPickCoords,
  onEnableHeatLayer,
  onEditIncident,
  onDeleteIncident
}) {
  const mapContainerRef = useRef(null);
  const modeBarRef = useRef(null);
  const controlsPanelRef = useRef(null);

  const mapRef = useRef(null);
  const smoothHeatRef = useRef(null);
  const hexGroupRef = useRef(null);
  const corridorGroupRef = useRef(null);
  const markersGroupRef = useRef(null);
  const registerPinRef = useRef(null);

  const isPickModeRef = useRef(isPickMode);
  const onPickCoordsRef = useRef(onPickCoords);
  const onEditRef = useRef(onEditIncident);
  const onDeleteRef = useRef(onDeleteIncident);

  isPickModeRef.current = isPickMode;
  onPickCoordsRef.current = onPickCoords;
  onEditRef.current = onEditIncident;
  onDeleteRef.current = onDeleteIncident;

  const [heatSettings, setHeatSettings] = useState(DEFAULT_HEAT_SETTINGS);
  const [controlsCollapsed, setControlsCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  const activePalette = HEAT_PALETTES[heatSettings.palette] || HEAT_PALETTES.thermal;
  const legendGradient = useMemo(() => {
    const stops = activePalette.stops
      .map(s => `rgb(${s.r}, ${s.g}, ${s.b}) ${Math.round(s.t * 100)}%`)
      .join(', ');
    return `linear-gradient(90deg, ${stops})`;
  }, [activePalette]);

  // Inicialización de Leaflet (segura ante StrictMode)
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [-34.7609, -58.4067],
      zoom: 13,
      zoomControl: true
    });

    const heatPane = map.createPane('heatPane');
    heatPane.style.zIndex = 350;
    heatPane.style.pointerEvents = 'none';

    const heatVectorPane = map.createPane('heatVectorPane');
    heatVectorPane.style.zIndex = 370;

    const heatLabelPane = map.createPane('heatLabelPane');
    heatLabelPane.style.zIndex = 385;
    heatLabelPane.style.pointerEvents = 'none';

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap | S.I.P. Lomas',
      maxZoom: 19
    }).addTo(map);

    const smoothHeat = createSmoothHeatLayer(DEFAULT_HEAT_SETTINGS);
    const hexGroup = L.layerGroup().addTo(map);
    const corridorGroup = L.layerGroup().addTo(map);
    const markersGroup = L.layerGroup().addTo(map);

    const stationPinIcon = L.divIcon({
      className: 'custom-station-pin',
      html: `<div class="relative flex items-center justify-center w-9 h-9">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <div class="relative w-7 h-7 rounded-full bg-cyan-500 border-2 border-white shadow-xl flex items-center justify-center text-slate-950 font-bold text-sm">+</div>
             </div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18]
    });

    const registerPin = L.marker([pickCoords.lat, pickCoords.lng], {
      icon: stationPinIcon,
      draggable: true
    });

    registerPin.on('dragend', e => {
      const pos = e.target.getLatLng();
      onPickCoordsRef.current(pos.lat, pos.lng, true);
    });

    map.on('click', e => {
      if (isPickModeRef.current) {
        onPickCoordsRef.current(e.latlng.lat, e.latlng.lng, true);
      }
    });

    [modeBarRef.current, controlsPanelRef.current].forEach(el => {
      if (el) {
        L.DomEvent.disableClickPropagation(el);
        L.DomEvent.disableScrollPropagation(el);
      }
    });

    mapRef.current = map;
    smoothHeatRef.current = smoothHeat;
    hexGroupRef.current = hexGroup;
    corridorGroupRef.current = corridorGroup;
    markersGroupRef.current = markersGroup;
    registerPinRef.current = registerPin;

    const t1 = setTimeout(() => map.invalidateSize(), 150);
    const t2 = setTimeout(() => map.invalidateSize(), 550);
    const onResize = () => map.invalidateSize();
    window.addEventListener('resize', onResize);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('resize', onResize);
      map.remove();
      mapRef.current = null;
      smoothHeatRef.current = null;
      hexGroupRef.current = null;
      corridorGroupRef.current = null;
      markersGroupRef.current = null;
      registerPinRef.current = null;
    };
  }, []);

  // Pin de selección de esquina cuando el drawer está abierto
  useEffect(() => {
    const map = mapRef.current;
    const pin = registerPinRef.current;
    if (!map || !pin) return;

    if (isPickMode) {
      pin.setLatLng([pickCoords.lat, pickCoords.lng]);
      if (!map.hasLayer(pin)) {
        pin.addTo(map);
      }
    } else if (map.hasLayer(pin)) {
      map.removeLayer(pin);
    }

    const t = setTimeout(() => map.invalidateSize(), 300);
    return () => clearTimeout(t);
  }, [isPickMode, pickCoords.lat, pickCoords.lng]);

  // Centrado por barrio seleccionado
  useEffect(() => {
    const map = mapRef.current;
    if (!map || isPickMode) return;
    const target = BARRIO_CENTERS[selectedBarrio];
    if (target) {
      map.flyTo([target[0], target[1]], target[2], { duration: 0.7 });
    }
  }, [selectedBarrio, isPickMode]);

  // Vuelo puntual al seleccionar tarjeta/punto crítico
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyTarget) return;
    map.flyTo([flyTarget.lat, flyTarget.lng], flyTarget.zoom || 16, { duration: 0.75 });
  }, [flyTarget]);

  // Renderizado exclusivo de la capa de calor híbrida
  useEffect(() => {
    const map = mapRef.current;
    const smoothHeat = smoothHeatRef.current;
    const hexGroup = hexGroupRef.current;
    const corridorGroup = corridorGroupRef.current;
    if (!map || !smoothHeat || !hexGroup || !corridorGroup) return;

    if (map.hasLayer(smoothHeat)) {
      map.removeLayer(smoothHeat);
    }
    hexGroup.clearLayers();
    corridorGroup.clearLayers();

    if (!showHeatLayer || incidents.length === 0) return;

    const pickHandler = latlng => onPickCoordsRef.current(latlng.lat, latlng.lng, true);
    const isPickFn = () => isPickModeRef.current;

    if (heatSettings.mode === 'smooth') {
      smoothHeat.addTo(map);
      smoothHeat.updateDataAndSettings(incidents, heatSettings);
    } else if (heatSettings.mode === 'hex') {
      renderHexHeatmap({
        map,
        group: hexGroup,
        data: incidents,
        heatSettings,
        isPickMode: isPickFn,
        onPickCoords: pickHandler
      });
    } else if (heatSettings.mode === 'corridors') {
      renderCorridorHeatmap({
        map,
        group: corridorGroup,
        data: incidents,
        heatSettings,
        isPickMode: isPickFn,
        onPickCoords: pickHandler
      });
    }
  }, [incidents, showHeatLayer, heatSettings]);

  // Renderizado de pines individuales con acciones de Editar / Eliminar en el popup
  useEffect(() => {
    const map = mapRef.current;
    const markersGroup = markersGroupRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();
    if (!showPinsLayer) return;

    incidents.forEach(item => {
      const pinColor = PIN_COLOR_MAP[item.tipo] || '#ef4444';
      const marker = L.circleMarker([item.lat, item.lng], {
        radius: 7,
        fillColor: pinColor,
        color: '#06090f',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.95
      });

      marker.on('click', e => {
        if (isPickModeRef.current) {
          L.DomEvent.stopPropagation(e);
          onPickCoordsRef.current(e.latlng.lat, e.latlng.lng, true);
        }
      });

      const popupHtml = `
        <div class="p-1.5 min-w-[235px] max-w-[285px]">
          <div class="flex items-center justify-between gap-2 mb-1">
            <span class="text-[11px] font-mono font-bold text-amber-400">${escapeHtml(item.sumario)}</span>
            <span class="text-[10px] font-mono text-cyan-300">${escapeHtml(item.comisaria)}</span>
          </div>
          <span class="inline-block text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 font-bold">${escapeHtml(item.tipo)}</span>
          <h4 class="font-bold text-sm text-white mt-1.5">${escapeHtml(item.interseccion)}</h4>
          <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(item.barrio)} • ${escapeHtml(item.fechaHora)} (${escapeHtml(item.franja)})</p>
          ${item.observaciones ? `<p class="text-[11px] text-slate-300 mt-1.5 bg-slate-900/90 p-2 rounded border border-slate-800">${escapeHtml(item.observaciones)}</p>` : ''}
          <div class="border-t border-slate-800 mt-2 pt-2 flex items-center justify-between gap-2">
            <span class="text-[10px] font-mono text-slate-400 truncate">Of.: <span class="text-slate-200">${escapeHtml(item.oficial)}</span></span>
            <div class="flex items-center gap-1.5">
              <button type="button" data-popup-edit="${item.id}" class="px-2 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-300 border border-cyan-500/40 text-[10px] font-mono font-semibold">Editar</button>
              <button type="button" data-popup-delete="${item.id}" class="px-2 py-0.5 rounded bg-red-500/20 hover:bg-red-500/35 text-red-300 border border-red-500/40 text-[10px] font-mono font-semibold">Borrar</button>
            </div>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('popupopen', e => {
        const el = e.popup.getElement();
        if (!el) return;
        const editBtn = el.querySelector(`[data-popup-edit="${item.id}"]`);
        const deleteBtn = el.querySelector(`[data-popup-delete="${item.id}"]`);

        if (editBtn) {
          editBtn.addEventListener('click', () => {
            map.closePopup();
            onEditRef.current(item);
          });
        }
        if (deleteBtn) {
          deleteBtn.addEventListener('click', () => {
            map.closePopup();
            onDeleteRef.current(item);
          });
        }
      });

      markersGroup.addLayer(marker);
    });
  }, [incidents, showPinsLayer]);

  const handleModeSelect = mode => {
    if (!showHeatLayer) onEnableHeatLayer();
    setHeatSettings(prev => ({ ...prev, mode }));
  };

  const handlePaletteSelect = palette => {
    if (!showHeatLayer) onEnableHeatLayer();
    setHeatSettings(prev => ({ ...prev, palette }));
  };

  const handleOpacityChange = val => {
    const opacity = Math.max(0.25, Math.min(1, Number(val) / 100));
    setHeatSettings(prev => ({ ...prev, opacity }));
    if (heatSettings.mode === 'smooth' && smoothHeatRef.current) {
      smoothHeatRef.current.setOpacity(opacity);
    }
  };

  const radiusLabel =
    heatSettings.mode === 'hex'
      ? 'Tamaño Hexágono'
      : heatSettings.mode === 'corridors'
        ? 'Alcance Corredor'
        : 'Radio / Dispersión';

  return (
    <section className="xl:col-span-5 bg-tactical-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl flex flex-col min-h-[360px] xl:min-h-[520px]">
      <div className="px-3.5 py-2.5 bg-tactical-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
          <MapIcon className="w-4 h-4 text-cyan-400" />
          <span>MAPA DE CALOR DELICTIVO — LOMAS DE ZAMORA</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono">
          <span className="text-slate-400">Intensidad:</span>
          <span
            style={{
              color: `rgb(${activePalette.stops[0].r}, ${activePalette.stops[0].g}, ${activePalette.stops[0].b})`
            }}
          >
            {activePalette.lowText}
          </span>
          <div className="w-20 h-2 rounded-full" style={{ background: legendGradient }} />
          <span
            className="font-bold"
            style={{
              color: `rgb(${activePalette.stops[activePalette.stops.length - 1].r}, ${activePalette.stops[activePalette.stops.length - 1].g}, ${activePalette.stops[activePalette.stops.length - 1].b})`
            }}
          >
            {activePalette.highText}
          </span>
        </div>
      </div>

      <div id="map-wrapper" className="flex-1">
        {isPickMode && (
          <div
            id="map-pick-banner"
            className="absolute top-14 left-1/2 -translate-x-1/2 z-[800] bg-cyan-950/95 border border-cyan-400 text-cyan-100 px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-2xl flex items-center gap-2 whitespace-nowrap"
          >
            <Crosshair className="w-4 h-4 text-cyan-400 animate-spin" />
            <span>Hacé clic en el mapa para fijar la esquina del parte</span>
          </div>
        )}

        <div
          ref={modeBarRef}
          id="heat-mode-bar"
          className="absolute top-3 right-3 z-[750] heat-glass-panel rounded-xl p-1 flex items-center gap-1"
        >
          {[
            { id: 'smooth', label: 'Calor Suave' },
            { id: 'hex', label: 'Hexágonos' },
            { id: 'corridors', label: 'Corredores' }
          ].map(tab => {
            const isActive = showHeatLayer && heatSettings.mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleModeSelect(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition flex items-center gap-1 border ${
                  isActive
                    ? 'bg-cyan-500/25 text-cyan-300 border-cyan-500/60'
                    : 'text-slate-300 hover:text-white border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          ref={controlsPanelRef}
          id="heat-controls-panel"
          className="absolute bottom-3 left-3 z-[750] heat-glass-panel rounded-xl w-[236px] max-w-[calc(100%-1.5rem)] overflow-hidden transition-all"
        >
          <div className="px-3 py-2 flex items-center justify-between border-b border-slate-800/80">
            <button
              type="button"
              onClick={() => setControlsCollapsed(prev => !prev)}
              className="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-cyan-300 hover:text-cyan-200 transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Ajustes de Calor</span>
              <span className="text-slate-400 text-[10px]">{controlsCollapsed ? '▸' : '▾'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!showHeatLayer) onEnableHeatLayer();
                setHeatSettings(DEFAULT_HEAT_SETTINGS);
              }}
              className="text-[10px] font-mono text-slate-400 hover:text-cyan-300 transition"
            >
              Reset
            </button>
          </div>

          {!controlsCollapsed && (
            <div className="p-3 space-y-2.5">
              <div>
                <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                  <span className="text-slate-400 uppercase">{radiusLabel}</span>
                  <span className="text-cyan-300 font-bold">{heatSettings.radiusMeters} m</span>
                </div>
                <input
                  type="range"
                  min="180"
                  max="900"
                  step="30"
                  value={heatSettings.radiusMeters}
                  onChange={e =>
                    setHeatSettings(prev => ({ ...prev, radiusMeters: Number(e.target.value) }))
                  }
                  className="heat-range"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                  <span className="text-slate-400 uppercase">Opacidad</span>
                  <span className="text-cyan-300 font-bold">
                    {Math.round(heatSettings.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="25"
                  max="100"
                  step="1"
                  value={Math.round(heatSettings.opacity * 100)}
                  onChange={e => handleOpacityChange(e.target.value)}
                  className="heat-range"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                  <span className="text-slate-400 uppercase">Intensidad</span>
                  <span className="text-cyan-300 font-bold">{heatSettings.intensity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="220"
                  step="5"
                  value={Math.round(heatSettings.intensity * 100)}
                  onChange={e =>
                    setHeatSettings(prev => ({
                      ...prev,
                      intensity: Math.max(0.5, Math.min(2.2, Number(e.target.value) / 100))
                    }))
                  }
                  className="heat-range"
                />
              </div>

              <div className="pt-1 border-t border-slate-800/80">
                <span className="block text-[10px] font-mono uppercase text-slate-400 mb-1.5">
                  Paleta Cromática
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {Object.entries(HEAT_PALETTES).map(([key, pal]) => {
                    const selected = heatSettings.palette === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handlePaletteSelect(key)}
                        className={`px-1.5 py-1 rounded text-[10px] font-mono border transition ${
                          selected
                            ? 'border-cyan-500/70 bg-cyan-500/20 text-cyan-200'
                            : 'border-slate-700 bg-tactical-950/70 text-slate-400 hover:text-white'
                        }`}
                      >
                        {pal.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        <div ref={mapContainerRef} id="map" />
      </div>
    </section>
  );
}
