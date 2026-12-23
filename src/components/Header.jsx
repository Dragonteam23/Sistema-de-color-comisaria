import { useEffect, useState } from 'react';
import { Database, FilePlus2, ShieldAlert } from 'lucide-react';

export default function Header({ dbConnected, totalSaved, onOpenNewReport }) {
  const [clock, setClock] = useState('--:--:--');

  useEffect(() => {
    const tick = () => {
      setClock(`${new Date().toLocaleTimeString('es-AR', { hour12: false })} ART`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="sticky top-0 z-[1000] bg-tactical-900/95 backdrop-blur-md border-b border-slate-800 px-4 py-2.5 shadow-lg">
      <div className="max-w-[1700px] mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-bold text-sm sm:text-base lg:text-lg tracking-tight text-white">
                S.I.P. LOMAS{' '}
                <span className="text-slate-400 font-normal hidden sm:inline">
                  — Centro de Operaciones y Carga de Guardia en Comisaría
                </span>
              </h1>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400 bg-emerald-950/70 border border-emerald-800/60 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                GUARDIA EN LÍNEA
              </span>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-full border ${
                  dbConnected
                    ? 'text-cyan-300 bg-cyan-950/70 border-cyan-800/60'
                    : 'text-red-300 bg-red-950/70 border-red-800/60'
                }`}
              >
                <Database className="w-3 h-3" />
<<<<<<< HEAD
                {dbConnected ? `FIRESTORE (${totalSaved})` : 'SIN CONEXIÓN BD'}
=======
                {dbConnected ? `SQLITE PERMANENTE (${totalSaved})` : 'SIN CONEXIÓN BD'}
>>>>>>> 52681a19ca43652110cdba67610e1bedb26c8e77
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              Jefatura Departamental Lomas de Zamora • Inteligencia Criminal y Prevención Operativa
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onOpenNewReport}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-[0_0_20px_rgba(6,182,212,0.35)] border border-cyan-400/30 active:scale-[0.98]"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>+ Registrar Parte / Incidente</span>
          </button>

          <div className="hidden xl:flex items-center text-right font-mono border-l border-slate-800 pl-4">
            <div>
              <div className="text-sm font-bold text-slate-200">{clock}</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wider">Partido de Lomas de Zamora</div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
