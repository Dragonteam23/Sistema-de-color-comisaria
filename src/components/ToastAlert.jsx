import { FileCheck2 } from 'lucide-react';

export default function ToastAlert({ toast }) {
  const visible = Boolean(toast);

  return (
    <div
      className={`fixed left-3 right-3 bottom-3 sm:left-auto sm:right-5 sm:bottom-5 z-[2000] transform transition-all duration-300 pointer-events-none max-w-sm w-auto sm:w-full ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-24 opacity-0'
      }`}
    >
      <div
        className={`bg-slate-900 border-l-4 ${
          toast?.variant === 'danger' ? 'border-red-500' : 'border-cyan-500'
        } border border-slate-700 rounded-xl p-4 shadow-2xl flex items-start gap-3`}
      >
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
            toast?.variant === 'danger' ? 'bg-red-500/20 text-red-400' : 'bg-cyan-500/20 text-cyan-400'
          }`}
        >
          <FileCheck2 className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-mono font-bold uppercase ${
                toast?.variant === 'danger' ? 'text-red-400' : 'text-cyan-400'
              }`}
            >
              {toast?.badge || 'Base Firestore Actualizada'}
            </span>
            <span className="text-[10px] font-mono text-emerald-400">PERMANENTE</span>
          </div>
          <p className="text-sm font-bold text-white mt-0.5 truncate">{toast?.title || ''}</p>
          <p className="text-xs text-slate-300 mt-0.5 truncate">{toast?.desc || ''}</p>
        </div>
      </div>
    </div>
  );
}
