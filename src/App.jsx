import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header';
import FilterSidebar from './components/FilterSidebar';
import TacticalMap from './components/TacticalMap';
import RightPanel from './components/RightPanel';
import ReportDrawer from './components/ReportDrawer';
import ToastAlert from './components/ToastAlert';
import { inferBarrioFromCoords } from './constants/tacticalData';
import {
  createIncidentApi,
  deleteIncidentApi,
  fetchHealth,
  fetchIncidents,
  updateIncidentApi
} from './services/api';

const INITIAL_FILTERS = {
  barrio: 'TODOS',
  comisaria: 'TODAS',
  tipo: 'TODOS',
  franja: 'TODAS',
  days: 30
};

export default function App() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbConnected, setDbConnected] = useState(false);

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [showHeatLayer, setShowHeatLayer] = useState(true);
  const [showPinsLayer, setShowPinsLayer] = useState(true);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pickCoords, setPickCoords] = useState({
    lat: -34.7609,
    lng: -58.4067,
    inferredBarrio: 'Lomas Centro',
    fromMapClick: false
  });

  const [flyTarget, setFlyTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const triggerToast = useCallback((badge, title, desc, variant = 'info') => {
    setToast({ badge, title, desc, variant });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const loadDatabaseData = useCallback(async () => {
    try {
      setLoading(true);
      const [health, items] = await Promise.all([fetchHealth(), fetchIncidents()]);
      setDbConnected(Boolean(health?.ok));
      setIncidents(items);
    } catch (err) {
      setDbConnected(false);
      triggerToast('Error de Base de Datos', 'No se pudo conectar con Firestore', err.message, 'danger');
    } finally {
      setLoading(false);
    }
  }, [triggerToast]);

  useEffect(() => {
    loadDatabaseData();
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [loadDatabaseData]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter(item => {
      const matchBarrio = filters.barrio === 'TODOS' || item.barrio === filters.barrio;
      const matchComisaria = filters.comisaria === 'TODAS' || item.comisaria === filters.comisaria;
      const matchTipo = filters.tipo === 'TODOS' || item.tipo === filters.tipo;
      const matchFranja = filters.franja === 'TODAS' || item.franja === filters.franja;
      const matchDays = item.daysAgo <= filters.days;
      return matchBarrio && matchComisaria && matchTipo && matchFranja && matchDays;
    });
  }, [incidents, filters]);

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const handleToggleLayer = layerName => {
    if (layerName === 'heat') {
      setShowHeatLayer(prev => !prev);
    } else if (layerName === 'pins') {
      setShowPinsLayer(prev => !prev);
    }
  };

  const handleSyncCoords = useCallback((lat, lng, fromMapClick = false) => {
    const roundedLat = Number(lat.toFixed(5));
    const roundedLng = Number(lng.toFixed(5));
    const inferredBarrio = inferBarrioFromCoords(roundedLat, roundedLng);
    setPickCoords({
      lat: roundedLat,
      lng: roundedLng,
      inferredBarrio,
      fromMapClick
    });
  }, []);

  const handleFocusSpot = useCallback((lat, lng, zoom = 16) => {
    setFlyTarget({ lat, lng, zoom, ts: Date.now() });
  }, []);

  const handleOpenNewReport = () => {
    setEditingIncident(null);
    handleSyncCoords(-34.7609, -58.4067, false);
    setDrawerOpen(true);
  };

  const handleEditIncident = item => {
    setEditingIncident(item);
    handleSyncCoords(item.lat, item.lng, false);
    setDrawerOpen(true);
    handleFocusSpot(item.lat, item.lng, 15);
  };

  const handleDeleteIncident = async item => {
    try {
      await deleteIncidentApi(item.id);
      setIncidents(prev => prev.filter(x => x.id !== item.id));
      triggerToast(
        'Parte Eliminado de Firestore',
        `${item.sumario} • ${item.tipo}`,
        `${item.comisaria} • Registro borrado permanentemente`,
        'danger'
      );
    } catch (err) {
      triggerToast('Error al Eliminar', item.sumario, err.message, 'danger');
    }
  };

  const handleSaveReport = async payload => {
    setSaving(true);
    try {
      if (editingIncident) {
        const updated = await updateIncidentApi(editingIncident.id, payload);
        setIncidents(prev => prev.map(x => (x.id === updated.id ? updated : x)));
        setDrawerOpen(false);
        setEditingIncident(null);
        handleFocusSpot(updated.lat, updated.lng, 15);
        triggerToast(
          'Parte Actualizado en Firestore',
          `${updated.sumario} • ${updated.tipo}`,
          `${updated.comisaria} • ${updated.oficial}`
        );
      } else {
        const created = await createIncidentApi(payload);
        setIncidents(prev => [created, ...prev]);
        setDrawerOpen(false);
        setFilters(INITIAL_FILTERS);
        handleFocusSpot(created.lat, created.lng, 15);
        triggerToast(
          'Parte Guardado en Firestore',
          `${created.sumario} • ${created.tipo}`,
          `${created.comisaria} • ${created.oficial}`
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-tactical-950 text-slate-100">
      <Header
        dbConnected={dbConnected}
        totalSaved={incidents.length}
        onOpenNewReport={handleOpenNewReport}
      />

      <main className="flex-1 max-w-[1700px] w-full mx-auto p-3 sm:p-4 grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <FilterSidebar
          filters={filters}
          showHeatLayer={showHeatLayer}
          showPinsLayer={showPinsLayer}
          onFilterChange={handleFilterChange}
          onToggleLayer={handleToggleLayer}
          onResetFilters={() => setFilters(INITIAL_FILTERS)}
        />

        <TacticalMap
          incidents={filteredIncidents}
          selectedBarrio={filters.barrio}
          showHeatLayer={showHeatLayer}
          showPinsLayer={showPinsLayer}
          isPickMode={drawerOpen}
          pickCoords={pickCoords}
          flyTarget={flyTarget}
          onPickCoords={handleSyncCoords}
          onEnableHeatLayer={() => setShowHeatLayer(true)}
          onEditIncident={handleEditIncident}
          onDeleteIncident={handleDeleteIncident}
        />

        <RightPanel
          incidents={filteredIncidents}
          loading={loading}
          onFocusSpot={handleFocusSpot}
          onEditIncident={handleEditIncident}
          onDeleteIncident={handleDeleteIncident}
        />
      </main>

      <ReportDrawer
        isOpen={drawerOpen}
        editingIncident={editingIncident}
        totalCount={incidents.length}
        pickCoords={pickCoords}
        saving={saving}
        onClose={() => {
          setDrawerOpen(false);
          setEditingIncident(null);
        }}
        onSyncCoords={handleSyncCoords}
        onFocusCoords={handleFocusSpot}
        onSubmit={handleSaveReport}
      />

      <ToastAlert toast={toast} />
    </div>
  );
}
